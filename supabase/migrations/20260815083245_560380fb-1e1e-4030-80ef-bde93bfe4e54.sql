
-- 1. Account status on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS status_note text,
  ADD COLUMN IF NOT EXISTS status_changed_at timestamptz,
  ADD COLUMN IF NOT EXISTS status_changed_by uuid;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_account_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_status_check
  CHECK (account_status IN ('active','suspended','banned','pending_deletion'));

-- 2. Admin privileges
CREATE TABLE IF NOT EXISTS public.admin_privileges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  can_change_status boolean NOT NULL DEFAULT false,
  can_zero_balance boolean NOT NULL DEFAULT false,
  can_delete_account boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.admin_privileges TO authenticated;
GRANT ALL ON public.admin_privileges TO service_role;
ALTER TABLE public.admin_privileges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view admin privileges" ON public.admin_privileges;
CREATE POLICY "Admins can view admin privileges" ON public.admin_privileges
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS trg_admin_privileges_updated ON public.admin_privileges;
CREATE TRIGGER trg_admin_privileges_updated BEFORE UPDATE ON public.admin_privileges
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed existing admins with full privileges
INSERT INTO public.admin_privileges (user_id, can_change_status, can_zero_balance, can_delete_account)
SELECT user_id, true, true, true FROM public.user_roles WHERE role = 'admin'
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_admin_privilege(_user_id uuid, _privilege text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'admin') AND EXISTS (
    SELECT 1 FROM public.admin_privileges p
    WHERE p.user_id = _user_id
      AND CASE _privilege
            WHEN 'change_status' THEN p.can_change_status
            WHEN 'zero_balance' THEN p.can_zero_balance
            WHEN 'delete_account' THEN p.can_delete_account
            ELSE false END
  )
$$;

-- 3. Scheduled account deletions (grace period)
CREATE TABLE IF NOT EXISTS public.account_deletions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_by uuid,
  note text,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'scheduled',
  purge_after timestamptz NOT NULL,
  restored_at timestamptz,
  purged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.account_deletions TO authenticated;
GRANT ALL ON public.account_deletions TO service_role;
ALTER TABLE public.account_deletions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view account deletions" ON public.account_deletions;
CREATE POLICY "Admins can view account deletions" ON public.account_deletions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can view own deletion record" ON public.account_deletions;
CREATE POLICY "Users can view own deletion record" ON public.account_deletions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP TRIGGER IF EXISTS trg_account_deletions_updated ON public.account_deletions;
CREATE TRIGGER trg_account_deletions_updated BEFORE UPDATE ON public.account_deletions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Moderation actions
CREATE OR REPLACE FUNCTION public.admin_set_account_status(_user_id uuid, _status text, _note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old_status text;
BEGIN
  IF NOT public.has_admin_privilege(auth.uid(), 'change_status') THEN
    RAISE EXCEPTION 'Not authorized to change account status';
  END IF;
  IF _status NOT IN ('active','suspended','banned') THEN
    RAISE EXCEPTION 'Invalid status %', _status;
  END IF;
  IF _user_id = auth.uid() THEN
    RAISE EXCEPTION 'Admins cannot change their own account status';
  END IF;

  SELECT account_status INTO old_status FROM public.profiles WHERE id = _user_id;
  IF old_status IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;

  UPDATE public.profiles
  SET account_status = _status, status_note = _note,
      status_changed_at = now(), status_changed_by = auth.uid()
  WHERE id = _user_id;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (_user_id,
    CASE _status WHEN 'suspended' THEN 'Account suspended'
                 WHEN 'banned' THEN 'Account banned'
                 ELSE 'Account reinstated' END,
    CASE _status
      WHEN 'suspended' THEN 'Your Bloom account has been suspended. Trading, withdrawals and transfers are disabled.'
      WHEN 'banned' THEN 'Your Bloom account has been banned and access has been revoked.'
      ELSE 'Your Bloom account has been reinstated. Full access has been restored.' END
    || COALESCE(' Note: ' || _note, ''),
    CASE _status WHEN 'active' THEN 'success' ELSE 'warning' END);

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (auth.uid(), 'account.status.' || _status, old_status, _status,
          COALESCE(_note, '') || ' | Affected user: ' || _user_id::text);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_zero_wallet_balance(_user_id uuid, _note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old_balance numeric;
BEGIN
  IF NOT public.has_admin_privilege(auth.uid(), 'zero_balance') THEN
    RAISE EXCEPTION 'Not authorized to zero wallet balances';
  END IF;

  SELECT COALESCE(balance, 0) INTO old_balance FROM public.profiles WHERE id = _user_id;
  IF old_balance IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;

  UPDATE public.profiles SET balance = 0 WHERE id = _user_id;
  UPDATE public.wallet_balances SET available = 0, locked = 0 WHERE user_id = _user_id;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (_user_id, 'Wallet balance adjusted',
    'Your wallet balance has been set to 0 by an administrator.' || COALESCE(' Note: ' || _note, ''),
    'warning');

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (auth.uid(), 'wallet.balance.zeroed', old_balance::text, '0',
          COALESCE(_note, '') || ' | Affected user: ' || _user_id::text);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_schedule_account_deletion(_user_id uuid, _grace_days integer DEFAULT 7, _note text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE snap jsonb; new_id uuid;
BEGIN
  IF NOT public.has_admin_privilege(auth.uid(), 'delete_account') THEN
    RAISE EXCEPTION 'Not authorized to delete accounts';
  END IF;
  IF _user_id = auth.uid() THEN
    RAISE EXCEPTION 'Admins cannot delete their own account';
  END IF;
  IF _grace_days IS NULL OR _grace_days < 0 OR _grace_days > 90 THEN
    RAISE EXCEPTION 'Grace period must be between 0 and 90 days';
  END IF;

  SELECT jsonb_build_object(
    'full_name', p.full_name, 'bloom_id', p.bloom_id, 'balance', COALESCE(p.balance,0),
    'is_premium', p.is_premium, 'account_status', p.account_status, 'created_at', p.created_at,
    'open_investments', (SELECT count(*) FROM public.investments i WHERE i.user_id = p.id AND i.status = 'active'),
    'pending_withdrawals', (SELECT count(*) FROM public.withdrawals w WHERE w.user_id = p.id AND w.status = 'pending')
  ) INTO snap FROM public.profiles p WHERE p.id = _user_id;
  IF snap IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;

  INSERT INTO public.account_deletions (user_id, requested_by, note, snapshot, purge_after)
  VALUES (_user_id, auth.uid(), _note, snap, now() + make_interval(days => _grace_days))
  RETURNING id INTO new_id;

  UPDATE public.profiles
  SET account_status = 'pending_deletion', status_note = _note,
      status_changed_at = now(), status_changed_by = auth.uid()
  WHERE id = _user_id;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (_user_id, 'Account scheduled for deletion',
    'Your Bloom account is scheduled for permanent deletion in ' || _grace_days || ' day(s).' || COALESCE(' Note: ' || _note, ''),
    'warning');

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (auth.uid(), 'account.deletion.scheduled', snap::text, 'pending_deletion',
          COALESCE(_note, '') || ' | grace_days=' || _grace_days || ' | Affected user: ' || _user_id::text);

  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_restore_account(_user_id uuid, _note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_admin_privilege(auth.uid(), 'delete_account') THEN
    RAISE EXCEPTION 'Not authorized to restore accounts';
  END IF;

  UPDATE public.account_deletions
  SET status = 'restored', restored_at = now()
  WHERE user_id = _user_id AND status = 'scheduled';

  UPDATE public.profiles
  SET account_status = 'active', status_note = _note,
      status_changed_at = now(), status_changed_by = auth.uid()
  WHERE id = _user_id;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (_user_id, 'Account restored',
    'Your Bloom account deletion was cancelled and your access has been restored.' || COALESCE(' Note: ' || _note, ''),
    'success');

  INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
  VALUES (auth.uid(), 'account.deletion.restored', 'pending_deletion', 'active',
          COALESCE(_note, '') || ' | Affected user: ' || _user_id::text);
END;
$$;
