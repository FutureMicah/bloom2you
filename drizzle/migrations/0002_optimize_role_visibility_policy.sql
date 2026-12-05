DROP POLICY IF EXISTS "Users and admins can view roles" ON public.user_roles;

CREATE POLICY "Users and admins can view roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );