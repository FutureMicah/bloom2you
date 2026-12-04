import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * True for accounts holding the `admin` role in user_roles.
 *
 * UI gate only. Every write in the role manager goes to the user_roles table
 * as the signed-in user, so Postgres RLS (has_role(auth.uid(), 'admin')) is
 * what actually authorises or rejects a change. A tampered client cannot
 * grant itself admin without that policy passing.
 */
export function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!active) return;
        if (!user) {
          setIsAdmin(false);
          return;
        }
        setUserId(user.id);
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .limit(1);
        if (!active) return;
        setIsAdmin(Array.isArray(data) && data.length > 0);
      } catch {
        if (active) setIsAdmin(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return { isAdmin, userId, loading };
}
