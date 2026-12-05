-- ============================================================================
-- Grant Ladypendent (Bloom ID: BLM-LPPZGR) the full admin privilege set
-- ============================================================================
--
-- WHAT THIS DOES
--   1. Resolves profiles.id from the unique bloom_id 'BLM-LPPZGR'.
--   2. Ensures BOTH user_roles rows exist: 'admin' AND 'super_admin'.
--   3. Upserts public.admin_privileges for that user with all four flags on:
--        can_change_status, can_zero_balance, can_delete_account,
--        can_appoint_super_admin
--   4. Writes one row to public.ncf_action_logs so the grant is traceable
--      (the in-app role UI never touches this table for privilege grants).
--
-- WHY BOTH ROLES MATTER (this is the bug behind "super admin but cannot delete")
--   The server-side guard public.has_admin_privilege(_user_id, 'delete_account')
--   is defined as:  has_role(_user_id, 'admin') AND admin_privileges.can_delete_account
--   It tests 'admin' ONLY. A user holding just 'super_admin' and no 'admin' row
--   fails that first condition, so every privileged RPC (delete, zero balance,
--   status change) rejects them no matter how strong their role looks in the UI.
--   So the role alone was never enough: the flag AND the 'admin' row are both
--   required. This migration guarantees both.
--
-- !!! IRREVERSIBILITY / TOP-LEVEL PROTECTION - READ BEFORE APPLYING !!!
--   Setting can_appoint_super_admin = true makes this account a TOP-LEVEL admin.
--   Once true, the app can no longer walk it back:
--     * public.admin_set_user_role raises
--       'The top-level appointment authority cannot be removed through this control'
--       when anyone tries to revoke her super_admin (see the v_target_is_top_level
--       branch), and raises
--       'The top-level admin cannot be removed through this control'
--       when anyone tries to strip her 'admin' row.
--     * The admin Roles screen renders her row as "Protected" (or "This is you"
--       for her own login) with NO action buttons at all.
--   So after this migration she can appoint/remove other super admins, and no
--   signed-in admin - including the original owner - can demote her from inside
--   the app. Undoing it requires direct database access (a new SQL statement
--   setting can_appoint_super_admin = false plus deleting the super_admin role),
--   which is exactly what this project does not have through the UI.
--
-- SAFETY
--   * Aborts (RAISE EXCEPTION) if the Bloom ID resolves to zero profiles or to
--     more than one profile. Nothing is written in that case; the whole
--     migration rolls back as one transaction.
--   * Idempotent: re-running it is a no-op apart from refreshed updated_at.
--   * Does not touch any other account, does not create or drop policies, does
--     not grant EXECUTE, and does not alter behaviour for anyone else.
--   * can_appoint_super_admin is added defensively with IF NOT EXISTS: in this
--     repo it only ever arrives via drizzle/migrations/0001, which may not have
--     been applied to the live database.
--
-- APPLYING THIS IS A SEPARATE, DELIBERATE STEP.
--   Committing this file does NOT change the live database. Permissions stay
--   exactly as they are until a migration runner (Lovable -> Supabase, or the
--   Supabase SQL editor) actually executes it against the live project.
-- ============================================================================

-- Defensive: this column is required by step 3 and is absent from the supabase/
-- migration history (only drizzle/migrations/0001 declares it).
ALTER TABLE public.admin_privileges
  ADD COLUMN IF NOT EXISTS can_appoint_super_admin boolean NOT NULL DEFAULT false;

DO $migration$
DECLARE
  v_bloom_id      constant text := 'BLM-LPPZGR';
  -- Advisory cross-check only: the account id the user quoted was '2854ca9b'.
  -- Mismatch raises a WARNING, never an abort, because bloom_id is the unique
  -- contract here and the quoted id may be a fragment/preview id.
  v_expected_prefix constant text := '2854ca9b';
  v_matches       integer;
  v_user_id       uuid;
  v_roles_before  text;
  v_privs_before  text;
  v_roles_after   text;
  v_privs_after   text;
  v_label         text;
BEGIN
  -- ------------------------------------------------------------------------
  -- Step 0: the enum value must already exist. Adding 'super_admin' to
  -- public.app_role inside this same transaction would make it unusable here
  -- ("unsafe use of new value"), so fail loudly instead of mysteriously.
  -- ------------------------------------------------------------------------
  SELECT e.enumlabel INTO v_label
  FROM pg_enum e
  JOIN pg_type t ON t.oid = e.enumtypid
  JOIN pg_namespace n ON n.oid = t.typnamespace
  WHERE n.nspname = 'public' AND t.typname = 'app_role' AND e.enumlabel = 'super_admin';

  IF v_label IS NULL THEN
    RAISE EXCEPTION
      'public.app_role has no super_admin label. Run "ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS ''super_admin'';" as its own migration, then re-run this one.'
      USING ERRCODE = '22023';
  END IF;

  -- ------------------------------------------------------------------------
  -- Step 1: resolve the account from the unique Bloom ID. Must be exactly one.
  -- upper()/trim() because the app generates uppercase ids but search fields
  -- are free text; bloom_id is UNIQUE so case folding cannot create ambiguity.
  -- ------------------------------------------------------------------------
  SELECT count(*) INTO v_matches
  FROM public.profiles p
  WHERE upper(trim(p.bloom_id)) = upper(v_bloom_id);

  IF v_matches = 0 THEN
    RAISE EXCEPTION 'Safety abort: Bloom ID % resolved to 0 profiles. No changes made.', v_bloom_id
      USING ERRCODE = '22023';
  END IF;

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Safety abort: Bloom ID % resolved to % profiles (expected exactly 1). No changes made.', v_bloom_id, v_matches
      USING ERRCODE = '22023';
  END IF;

  SELECT p.id INTO v_user_id
  FROM public.profiles p
  WHERE upper(trim(p.bloom_id)) = upper(v_bloom_id);

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Safety abort: Bloom ID % resolved to a null id. No changes made.', v_bloom_id
      USING ERRCODE = '22023';
  END IF;

  IF left(v_user_id::text, 8) <> v_expected_prefix THEN
    RAISE WARNING 'Resolved % to %, which does not start with the quoted account id %. Continuing because bloom_id is the unique key; double-check this is the right person.',
      v_bloom_id, v_user_id, v_expected_prefix;
  END IF;

  -- ------------------------------------------------------------------------
  -- Snapshot for the audit row.
  -- ------------------------------------------------------------------------
  SELECT COALESCE(string_agg(ur.role::text, ', ' ORDER BY ur.role::text), 'none')
    INTO v_roles_before
  FROM public.user_roles ur
  WHERE ur.user_id = v_user_id;

  SELECT COALESCE(concat_ws(',',
           CASE WHEN ap.can_change_status THEN 'change_status' END,
           CASE WHEN ap.can_zero_balance THEN 'zero_balance' END,
           CASE WHEN ap.can_delete_account THEN 'delete_account' END,
           CASE WHEN ap.can_appoint_super_admin THEN 'appoint_super_admin' END), 'none')
    INTO v_privs_before
  FROM public.admin_privileges ap
  WHERE ap.user_id = v_user_id;

  v_privs_before := COALESCE(v_privs_before, 'none');

  -- ------------------------------------------------------------------------
  -- Step 2: ensure both role rows. 'admin' is NOT implied by 'super_admin'
  -- anywhere in the SQL, so it has to be written explicitly.
  -- ------------------------------------------------------------------------
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'super_admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  -- ------------------------------------------------------------------------
  -- Step 3: upsert the privilege row with all four flags.
  -- user_id is UNIQUE on admin_privileges, so this cannot duplicate.
  -- ------------------------------------------------------------------------
  INSERT INTO public.admin_privileges (
    user_id,
    can_change_status,
    can_zero_balance,
    can_delete_account,
    can_appoint_super_admin,
    updated_at
  )
  VALUES (v_user_id, true, true, true, true, now())
  ON CONFLICT (user_id) DO UPDATE
    SET can_change_status        = true,
        can_zero_balance         = true,
        can_delete_account       = true,
        can_appoint_super_admin  = true,
        updated_at               = now();

  -- ------------------------------------------------------------------------
  -- Step 4: audit trail. admin_id stays NULL because a migration is not a
  -- signed-in actor; the note names the target instead.
  -- ------------------------------------------------------------------------
  SELECT COALESCE(string_agg(ur.role::text, ', ' ORDER BY ur.role::text), 'none')
    INTO v_roles_after
  FROM public.user_roles ur
  WHERE ur.user_id = v_user_id;

  SELECT COALESCE(concat_ws(',',
           CASE WHEN ap.can_change_status THEN 'change_status' END,
           CASE WHEN ap.can_zero_balance THEN 'zero_balance' END,
           CASE WHEN ap.can_delete_account THEN 'delete_account' END,
           CASE WHEN ap.can_appoint_super_admin THEN 'appoint_super_admin' END), 'none')
    INTO v_privs_after
  FROM public.admin_privileges ap
  WHERE ap.user_id = v_user_id;

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (
    NULL,
    'admin.privileges.granted_all',
    format('roles: %s | privileges: %s', v_roles_before, v_privs_before),
    format('roles: %s | privileges: %s', v_roles_after, v_privs_after),
    format('Migration grant for bloom_id %s (user %s). Top-level: irreversible in-app.', v_bloom_id, v_user_id)
  );

  -- ------------------------------------------------------------------------
  -- Step 5: prove it landed inside the same transaction.
  -- ------------------------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = v_user_id AND ur.role = 'admin'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Verification failed: roles are %, expected admin + super_admin.', v_roles_after
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = v_user_id AND ur.role = 'super_admin'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Verification failed: roles are %, expected admin + super_admin.', v_roles_after
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.admin_privileges ap
    WHERE ap.user_id = v_user_id
      AND ap.can_change_status
      AND ap.can_zero_balance
      AND ap.can_delete_account
      AND ap.can_appoint_super_admin
  ) THEN
    RAISE EXCEPTION 'Verification failed: privileges are %, expected all four true.', v_privs_after
      USING ERRCODE = '22023';
  END IF;

  RAISE NOTICE 'Granted full admin privileges to % (user %): roles=%, privileges=%',
    v_bloom_id, v_user_id, v_roles_after, v_privs_after;
END;
$migration$;
