import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, Ban, Clock, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

type Status = "active" | "suspended" | "banned" | "pending_deletion";

interface StatusState {
  status: Status;
  note: string | null;
  changedAt: string | null;
}

/**
 * Reads the signed-in user's moderation status in real time.
 * - suspended  → sticky banner, browsing allowed, money actions blocked server-side
 * - banned / pending_deletion → full lockout screen with forced sign-out
 */
export default function AccountStatusGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StatusState>({ status: "active", note: null, changedAt: null });

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const load = async (userId: string) => {
      const { data } = await supabase
        .from("profiles")
        .select("account_status, status_note, status_changed_at")
        .eq("id", userId)
        .maybeSingle();
      if (!data) return;
      setState({
        status: (data.account_status as Status) || "active",
        note: data.status_note ?? null,
        changedAt: data.status_changed_at ?? null,
      });
    };

    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await load(user.id);
      channel = supabase
        .channel("account-status-live")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
          () => load(user.id),
        )
        .subscribe();
    })();

    return () => { if (channel) supabase.removeChannel(channel); };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

  if (state.status === "banned" || state.status === "pending_deletion") {
    const banned = state.status === "banned";
    return (
      <div className="min-h-screen grid place-items-center bg-background px-6">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-md w-full rounded-3xl bg-card shadow-floating p-8 text-center"
        >
          <div className={`mx-auto h-14 w-14 grid place-items-center rounded-full ${banned ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"} animate-glow-pulse`}>
            {banned ? <Ban className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight">
            {banned ? "Account banned" : "Account scheduled for deletion"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {banned
              ? "Access to this Bloom account has been revoked by an administrator."
              : "This account is locked and will be permanently deleted once the grace period ends."}
          </p>
          {state.note && (
            <p className="mt-4 rounded-2xl bg-muted/60 p-3 text-sm">
              <span className="font-semibold">Note from support: </span>{state.note}
            </p>
          )}
          <Button onClick={signOut} className="mt-6 w-full press">
            <LogOut className="h-4 w-4 mr-2" />Sign out
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Believe this is a mistake? Reply to your latest Bloom notification or contact support.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      {state.status === "suspended" && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="sticky top-0 z-40 border-b border-warning/30 bg-warning/10 backdrop-blur-md"
          role="status"
        >
          <div className="max-w-[1400px] mx-auto flex items-start gap-3 px-4 py-3">
            <AlertTriangle className="h-4 w-4 mt-0.5 text-warning shrink-0 animate-glow-pulse" />
            <div className="text-sm">
              <p className="font-semibold">Your account is suspended</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Trading, withdrawals and transfers are disabled while your account is under review.
                {state.note ? ` Note: ${state.note}` : ""}
              </p>
            </div>
          </div>
        </motion.div>
      )}
      {children}
    </>
  );
}
