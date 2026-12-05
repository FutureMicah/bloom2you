ALTER TABLE public.admin_privileges
  ADD COLUMN IF NOT EXISTS can_appoint_super_admin boolean NOT NULL DEFAULT false;

UPDATE public.admin_privileges
SET can_appoint_super_admin = true
WHERE user_id = 'fcc04a2b-7a8a-4054-ad00-82bbe2895b9b'::uuid;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can modify roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users and admins can view roles" ON public.user_roles;

CREATE POLICY "Users and admins can view roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  _target_user_id uuid,
  _role public.app_role,
  _enabled boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_can_appoint_super_admin boolean := false;
  v_target_is_top_level boolean := false;
  v_before text;
  v_after text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Sign-in required' USING ERRCODE = '42501';
  END IF;

  IF _target_user_id IS NULL OR _role NOT IN ('admin'::public.app_role, 'super_admin'::public.app_role) THEN
    RAISE EXCEPTION 'Invalid role change' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _target_user_id) THEN
    RAISE EXCEPTION 'The selected account does not exist' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(ap.can_appoint_super_admin, false)
    INTO v_can_appoint_super_admin
  FROM public.admin_privileges ap
  WHERE ap.user_id = v_actor;

  SELECT EXISTS (
    SELECT 1 FROM public.admin_privileges ap
    WHERE ap.user_id = _target_user_id AND ap.can_appoint_super_admin
  ) INTO v_target_is_top_level;

  IF _role = 'admin'::public.app_role AND NOT public.has_role(v_actor, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Admin access is required to change admin roles' USING ERRCODE = '42501';
  END IF;

  IF _role = 'super_admin'::public.app_role AND NOT v_can_appoint_super_admin THEN
    RAISE EXCEPTION 'Only the top-level admin can change super-admin access' USING ERRCODE = '42501';
  END IF;

  IF _role = 'admin'::public.app_role AND NOT _enabled AND v_target_is_top_level THEN
    RAISE EXCEPTION 'The top-level admin cannot be removed through this control' USING ERRCODE = '42501';
  END IF;

  IF _role = 'admin'::public.app_role AND NOT _enabled
     AND EXISTS (
       SELECT 1 FROM public.user_roles ur
       WHERE ur.user_id = _target_user_id AND ur.role = 'super_admin'::public.app_role
     ) AND NOT v_can_appoint_super_admin THEN
    RAISE EXCEPTION 'Only the top-level admin can change a super-admin account' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(string_agg(ur.role::text, ', ' ORDER BY ur.role::text), 'none')
    INTO v_before
  FROM public.user_roles ur
  WHERE ur.user_id = _target_user_id;

  IF _role = 'admin'::public.app_role THEN
    IF _enabled THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (_target_user_id, 'admin'::public.app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    ELSE
      DELETE FROM public.user_roles
      WHERE user_id = _target_user_id
        AND role IN ('admin'::public.app_role, 'super_admin'::public.app_role);
    END IF;
  ELSE
    IF _enabled THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (_target_user_id, 'admin'::public.app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
      INSERT INTO public.user_roles (user_id, role)
      VALUES (_target_user_id, 'super_admin'::public.app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    ELSE
      IF v_target_is_top_level THEN
        RAISE EXCEPTION 'The top-level appointment authority cannot be removed through this control' USING ERRCODE = '42501';
      END IF;
      DELETE FROM public.user_roles
      WHERE user_id = _target_user_id AND role = 'super_admin'::public.app_role;
    END IF;
  END IF;

  SELECT COALESCE(string_agg(ur.role::text, ', ' ORDER BY ur.role::text), 'none')
    INTO v_after
  FROM public.user_roles ur
  WHERE ur.user_id = _target_user_id;

  IF v_before IS DISTINCT FROM v_after THEN
    INSERT INTO public.ncf_action_logs (admin_id, action_key, old_value, new_value, note)
    VALUES (
      v_actor,
      CASE WHEN _role = 'super_admin'::public.app_role
        THEN CASE WHEN _enabled THEN 'admin.super_admin.granted' ELSE 'admin.super_admin.revoked' END
        ELSE CASE WHEN _enabled THEN 'admin.admin.granted' ELSE 'admin.admin.revoked' END
      END,
      v_before,
      v_after,
      'Target account: ' || _target_user_id::text
    );
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean) TO authenticated, service_role;