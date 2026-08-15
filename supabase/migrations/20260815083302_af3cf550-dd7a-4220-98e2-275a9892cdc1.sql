
REVOKE EXECUTE ON FUNCTION public.admin_set_account_status(uuid, text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_zero_wallet_balance(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_schedule_account_deletion(uuid, integer, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_restore_account(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_admin_privilege(uuid, text) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.admin_set_account_status(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_zero_wallet_balance(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_schedule_account_deletion(uuid, integer, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_restore_account(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_admin_privilege(uuid, text) TO authenticated, service_role;
