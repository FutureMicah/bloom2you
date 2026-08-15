import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { AdminPrivileges } from "@/hooks/useAdminPrivileges";
import { AlertTriangle, Ban, Loader2, PauseCircle, RotateCcw, ShieldCheck, Trash2, Wallet } from "lucide-react";

export interface ModerationUser {
  id: string;
  full_name: string | null;
  bloom_id?: string | null;
  balance?: number | null;
  is_premium?: boolean | null;
  account_status?: string | null;
  created_at?: string;
}

interface Props {
  user: ModerationUser | null;
  privileges: AdminPrivileges;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

interface ImpactSummary {
  pendingWithdrawals: number;
  activeInvestments: number;
  pendingTransfers: number;
  openDeposits: number;
}

export default function UserModerationDialog({ user, privileges, onOpenChange, onDone }: Props) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [graceDays, setGraceDays] = useState("7");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);

  const status = user?.account_status || "active";
  const deletePhrase = useMemo(
    () => `DELETE ${(user?.bloom_id || user?.full_name || "ACCOUNT").toUpperCase()}`,
    [user]
  );

  useEffect(() => {
    setNote("");
    setConfirmText("");
    setGraceDays("7");
    setImpact(null);
    if (!user) return;
    (async () => {
      const [w, i, t, d] = await Promise.all([
        supabase.from("withdrawals").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
        supabase.from("investments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "active"),
        supabase.from("internal_transfers").select("id", { count: "exact", head: true }).eq("sender_id", user.id).eq("status", "pending"),
        supabase.from("deposits").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
      ]);
      setImpact({
        pendingWithdrawals: w.count || 0,
        activeInvestments: i.count || 0,
        pendingTransfers: t.count || 0,
        openDeposits: d.count || 0,
      });
    })();
  }, [user]);

  const run = async (key: string, fn: string, params: Record<string, unknown>, success: string) => {
    setBusy(key);
    const { error } = await (supabase as any).rpc(fn, params);
    setBusy(null);
    if (error) {
      toast({ title: "Action blocked", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: success, description: "The user has been notified and the action was logged." });
    setConfirmText("");
    onDone();
    onOpenChange(false);
  };

  if (!user) return null;

  const statusTone =
    status === "banned" ? "bg-destructive/15 text-destructive"
      : status === "suspended" ? "bg-yellow-500/15 text-yellow-600"
      : status === "pending_deletion" ? "bg-orange-500/15 text-orange-500"
      : "bg-emerald-500/15 text-emerald-500";

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            Account moderation
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border border-border/50 p-3 text-sm space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{user.full_name || "Unnamed user"}</span>
            <Badge className={statusTone}>{status.replace("_", " ")}</Badge>
          </div>
          <div className="text-xs text-muted-foreground font-mono">{user.bloom_id || user.id}</div>
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <div>Balance: <span className="font-semibold">${Number(user.balance || 0).toFixed(2)}</span></div>
            <div>Premium: <span className="font-semibold">{user.is_premium ? "Yes" : "No"}</span></div>
            <div>Pending withdrawals: <span className="font-semibold">{impact?.pendingWithdrawals ?? "…"}</span></div>
            <div>Active investments: <span className="font-semibold">{impact?.activeInvestments ?? "…"}</span></div>
            <div>Pending transfers: <span className="font-semibold">{impact?.pendingTransfers ?? "…"}</span></div>
            <div>Pending deposits: <span className="font-semibold">{impact?.openDeposits ?? "…"}</span></div>
          </div>
        </div>

        <div>
          <Label htmlFor="mod-note">Note (optional)</Label>
          <Textarea
            id="mod-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Shown to the user and stored in the audit log"
            rows={2}
          />
        </div>

        <Separator />

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Status</p>
          {!privileges.can_change_status && (
            <p className="text-xs text-muted-foreground">You are not authorized to change account status.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm" variant="outline"
              disabled={!privileges.can_change_status || busy !== null || status === "suspended"}
              onClick={() => run("suspend", "admin_set_account_status", { _user_id: user.id, _status: "suspended", _note: note || null }, "Account suspended")}
            >
              {busy === "suspend" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <PauseCircle className="w-3 h-3 mr-1" />}Suspend
            </Button>
            <Button
              size="sm" variant="destructive"
              disabled={!privileges.can_change_status || busy !== null || status === "banned"}
              onClick={() => run("ban", "admin_set_account_status", { _user_id: user.id, _status: "banned", _note: note || null }, "Account banned")}
            >
              {busy === "ban" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Ban className="w-3 h-3 mr-1" />}Ban
            </Button>
            <Button
              size="sm" variant="outline"
              disabled={!privileges.can_change_status || busy !== null || status === "active"}
              onClick={() => run("reinstate", "admin_set_account_status", { _user_id: user.id, _status: "active", _note: note || null }, "Account reinstated")}
            >
              {busy === "reinstate" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <RotateCcw className="w-3 h-3 mr-1" />}Reinstate
            </Button>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Wallet</p>
          {!privileges.can_zero_balance && (
            <p className="text-xs text-muted-foreground">You are not authorized to zero wallet balances.</p>
          )}
          <Button
            size="sm" variant="outline"
            disabled={!privileges.can_zero_balance || busy !== null}
            onClick={() => run("zero", "admin_zero_wallet_balance", { _user_id: user.id, _note: note || null }, "Wallet balance zeroed")}
          >
            {busy === "zero" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Wallet className="w-3 h-3 mr-1" />}Zero all balances
          </Button>
        </div>

        <Separator />

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-destructive flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Danger zone
          </p>
          {!privileges.can_delete_account ? (
            <p className="text-xs text-muted-foreground">You are not authorized to delete accounts.</p>
          ) : status === "pending_deletion" ? (
            <Button
              size="sm" variant="outline" disabled={busy !== null}
              onClick={() => run("restore", "admin_restore_account", { _user_id: user.id, _note: note || null }, "Account restored")}
            >
              {busy === "restore" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <RotateCcw className="w-3 h-3 mr-1" />}Cancel deletion & restore
            </Button>
          ) : (
            <>
              <div>
                <Label htmlFor="grace">Grace period before permanent purge (days, 0 = immediate)</Label>
                <Input id="grace" type="number" min={0} max={90} value={graceDays} onChange={(e) => setGraceDays(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="confirm">Type <span className="font-mono text-destructive">{deletePhrase}</span> to confirm</Label>
                <Input id="confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder={deletePhrase} />
              </div>
              <Button
                size="sm" variant="destructive" className="w-full"
                disabled={busy !== null || confirmText.trim() !== deletePhrase}
                onClick={() => run(
                  "delete",
                  "admin_schedule_account_deletion",
                  { _user_id: user.id, _grace_days: Math.max(0, Math.min(90, Number(graceDays) || 0)), _note: note || null },
                  "Deletion scheduled"
                )}
              >
                {busy === "delete" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Trash2 className="w-3 h-3 mr-1" />}
                Schedule permanent deletion
              </Button>
              <p className="text-[11px] text-muted-foreground">
                The account is locked immediately. It can be restored until the grace period ends.
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
