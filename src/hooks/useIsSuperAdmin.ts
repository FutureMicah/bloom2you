import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * True only for accounts holding the `super_admin` role.
 *
 * The client check is a UI gate only: every role read/write goes through
 * SECURITY DEFINER functions in Postgres (admin_set_user_role,
 * admin_list_role_assignments) that re-check the caller, so a tampered client
 * cannot grant itself anything.
 */
export function useIsSuperAdmin() {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { if (active) { setIsSuperAdmin(false); setLoading(false); } return; }
        const { data, error } = await supabase.rpc("is_super_admin", { _user_id: user.id });
        if (!active) return;
        setIsSuperAdmin(!error && data === true);
      } catch {
        if (active) setIsSuperAdmin(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return { isSuperAdmin, loading };
}
