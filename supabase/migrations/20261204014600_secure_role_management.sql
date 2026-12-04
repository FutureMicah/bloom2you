-- Secure admin / super admin appointment workflow
--
-- Threat model this closes:
--   * the original "Admins can manage roles" policy (created in
--     20251027192457) was never dropped, so ANY admin could INSERT/UPDATE/
--     DELETE rows in user_roles and silently promote themselves. It is
--     dropped below and the table is made read-only for end users.
--   * role writes now happen only through SECURITY DEFINER functions that
--     verify the caller is a super admin, refuse self-modification and
--     refuse to remove the last super admin.
--
-- Bootstrap (intentional): there is no public "become the first super admin"
-- path. Because no super admin exists yet, the very first one must be
-- appointed with a trusted manual DB operation (Supabase SQL editor /
-- service-role), for example:
--
--   INSERT INTO public.user_roles (user_id, role)
--   SELECT id, 'super_admin' FROM auth.users WHERE email = 'owner@example.com'
--   ON CONFLICT (user_id, role) DO NOTHING;
--
-- After that single manual step everything else can be done from the UI.

-- 1. Role hierarchy: super_admin satisfies every 'admin' check in the app,
--    so all existing RLS policies and has_admin_privilege() keep working.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND (
        ur.role = _role
        OR (_role = 'admin'::public.app_role AND ur.role = 'super_admin'::public.app_role)
      )
  )
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'super_admin'::public.app_role
  )
$$;

REVOKE ALL ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;

-- 2. Close the legacy escalation policies on user_roles
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can modify roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins view all roles" ON public.user_roles;

CREATE POLICY "Super admins manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

-- Role membership is now written only by the SECURITY DEFINER functions
-- below (they run as the table owner, so these grants do not block them).
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

-- 3. Defence in depth for any direct table access (SQL editor, service role,
--    future code paths): no self-escalation, no privilege required, and the
--    last super admin can never be removed by an authenticated session.
CREATE OR REPLACE FUNCTION public.guard_user_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user uuid;
  remaining int;
BEGIN
  target_user := COALESCE(NEW.user_id, OLD.user_id);

  -- Default signup only ever inserts the plain 'user' role.
  IF TG_OP = 'INSERT' AND NEW.role = 'user'::public.app_role THEN
    RETURN NEW;
  END IF;

  -- No end-user auth context means a trusted DB operation (migration, SQL
  -- editor, service role). That is the only way to bootstrap a super admin.
  IF auth.uid() IS NOT NULL THEN
    IF target_user = auth.uid() THEN
      RAISE EXCEPTION 'You cannot change your own role'
        USING ERRCODE = '42501';
    END IF;
    IF NOT public.is_super_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only super admins can change roles'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP IN ('DELETE', 'UPDATE') AND OLD.role = 'super_admin'::public.app_role THEN
    SELECT count(DISTINCT user_id) INTO remaining
    FROM public.user_roles
    WHERE role = 'super_admin'::public.app_role AND user_id <> OLD.user_id;
    IF remaining = 0 THEN
      RAISE EXCEPTION 'Cannot remove the last super admin'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_role_changes ON public.user_roles;
CREATE TRIGGER trg_guard_user_role_changes
  BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_role_changes();

-- 4. Read model for the role manager (super admin only)
CREATE OR REPLACE FUNCTION public.admin_list_role_assignments(
  _search text DEFAULT NULL,
  _limit integer DEFAULT 100
)
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  bloom_id text,
  referral_code text,
  account_status text,
  roles text[],
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  term text := NULLIF(btrim(COALESCE(_search, '')), '');
  max_rows int := LEAST(GREATEST(COALESCE(_limit, 100), 1), 500);
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only super admins can view role assignments'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    u.email::text,
    p.full_name,
    p.bloom_id,
    p.referral_code,
    COALESCE(p.account_status, 'active'),
    COALESCE(array_agg(r.role::text ORDER BY r.role::text) FILTER (WHERE r.role IS NOT NULL), '{}'::text[]),
    p.created_at
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  LEFT JOIN public.user_roles r ON r.user_id = p.id
  WHERE term IS NULL
     OR p.full_name ILIKE '%' || term || '%'
     OR p.bloom_id ILIKE '%' || term || '%'
     OR p.referral_code ILIKE '%' || term || '%'
     OR u.email ILIKE '%' || term || '%'
  GROUP BY p.id, u.email, p.full_name, p.bloom_id, p.referral_code, p.account_status, p.created_at
  ORDER BY (max(r.created_at) FILTER (WHERE r.role <> 'user'::public.app_role)) DESC NULLS LAST,
           p.created_at DESC
  LIMIT max_rows;
END;
$$;

-- 5. The only supported way to appoint or revoke an admin / super admin
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  _user_id uuid,
  _role text,
  _note text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller uuid := auth.uid();
  previous_roles text[];
  super_admin_count int;
  target_name text;
  normalized text := lower(btrim(COALESCE(_role, '')));
  audit_note text;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to change roles'
      USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_super_admin(caller) THEN
    RAISE EXCEPTION 'Only super admins can grant or revoke admin roles'
      USING ERRCODE = '42501';
  END IF;

  IF normalized NOT IN ('user', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Unsupported role %', _role USING ERRCODE = '22023';
  END IF;

  IF _user_id = caller THEN
    RAISE EXCEPTION 'Super admins cannot change their own role'
      USING ERRCODE = '42501';
  END IF;

  SELECT p.full_name INTO target_name FROM public.profiles p WHERE p.id = _user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(array_agg(ur.role::text), '{}'::text[])
  INTO previous_roles
  FROM public.user_roles ur
  WHERE ur.user_id = _user_id;

  IF 'super_admin' = ANY(previous_roles) AND normalized <> 'super_admin' THEN
    SELECT count(DISTINCT ur.user_id) INTO super_admin_count
    FROM public.user_roles ur
    WHERE ur.role = 'super_admin'::public.app_role;
    IF super_admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot remove the last super admin'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  IF normalized = 'user' THEN
    DELETE FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('admin'::public.app_role, 'super_admin'::public.app_role);
  ELSE
    IF normalized = 'admin' THEN
      -- an admin appointment never leaves a stale super_admin row behind
      DELETE FROM public.user_roles
      WHERE user_id = _user_id AND role = 'super_admin'::public.app_role;
    END IF;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, normalized::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  -- every account keeps its baseline 'user' role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'user'::public.app_role)
  ON CONFLICT DO NOTHING;

  -- make sure a new admin has a privileges row so the moderation RPCs work
  IF normalized IN ('admin', 'super_admin') THEN
    INSERT INTO public.admin_privileges (user_id)
    VALUES (_user_id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  audit_note := left(
    COALESCE(NULLIF(btrim(COALESCE(_note, '')), ''), 'Role assignment from admin panel')
    || ' | Affected user: ' || _user_id::text,
    255
  );

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (
    caller,
    CASE WHEN normalized = 'user' THEN 'admin.role.revoked' ELSE 'admin.role.granted' END,
    array_to_string(previous_roles, ','),
    normalized,
    audit_note
  );

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    _user_id,
    CASE normalized
      WHEN 'super_admin' THEN 'Super admin access granted'
      WHEN 'admin' THEN 'Admin access granted'
      ELSE 'Admin access removed'
    END,
    CASE normalized
      WHEN 'super_admin' THEN 'You now have super admin access to the Bloom control center.'
      WHEN 'admin' THEN 'You now have admin access to the Bloom control center.'
      ELSE 'Your admin access to the Bloom control center has been removed.'
    END || COALESCE(' Note: ' || NULLIF(btrim(COALESCE(_note, '')), ''), ''),
    CASE WHEN normalized = 'user' THEN 'warning' ELSE 'success' END
  );

  RETURN normalized;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_role_assignments(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_user_role(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_role_assignments(text, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, text, text) TO authenticated, service_role;
