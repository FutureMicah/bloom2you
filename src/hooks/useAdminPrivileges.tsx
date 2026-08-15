import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface AdminPrivileges {
  can_change_status: boolean;
  can_zero_balance: boolean;
  can_delete_account: boolean;
}

const NONE: AdminPrivileges = {
  can_change_status: false,
  can_zero_balance: false,
  can_delete_account: false,
};

/** Reads the signed-in admin's granular privileges. Server functions enforce the same rules. */
export function useAdminPrivileges() {
  const [privileges, setPrivileges] = useState<AdminPrivileges>(NONE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) { setPrivileges(NONE); setLoading(false); } return; }
      const { data } = await (supabase as any)
        .from("admin_privileges")
        .select("can_change_status, can_zero_balance, can_delete_account")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;
      setPrivileges(data ? (data as AdminPrivileges) : NONE);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  return { privileges, loading };
}
