import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Send as SendIcon, Sparkles } from "lucide-react";

type Row = {
  id: string;
  when: string;
  kind: "deposit" | "withdrawal" | "transfer_in" | "transfer_out" | "transaction";
  title: string;
  subtitle: string;
  amount: number;
  status: string;
  positive: boolean;
};

const iconFor = (k: Row["kind"]) => {
  if (k === "deposit" || k === "transfer_in") return ArrowDownLeft;
  if (k === "withdrawal" || k === "transfer_out") return ArrowUpRight;
  if (k === "transaction") return Sparkles;
  return ArrowLeftRight;
};

export default function Activity() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [dep, wit, tin, tout, tx] = await Promise.all([
        supabase.from("deposits").select("id, amount, currency, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("withdrawals").select("id, amount, asset_symbol, status, wallet_address, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("internal_transfers").select("id, amount, currency, status, sender_bloom_id, created_at").eq("recipient_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("internal_transfers").select("id, amount, currency, status, recipient_bloom_id, created_at").eq("sender_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("transactions").select("id, amount, type, description, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
      ]);
      const merged: Row[] = [
        ...((dep.data || []) as any[]).map((d) => ({ id: `d-${d.id}`, when: d.created_at, kind: "deposit" as const, title: `Deposit ${d.currency}`, subtitle: `Status: ${d.status}`, amount: Number(d.amount), status: d.status, positive: true })),
        ...((wit.data || []) as any[]).map((d) => ({ id: `w-${d.id}`, when: d.created_at, kind: "withdrawal" as const, title: `Withdraw ${d.asset_symbol}`, subtitle: (d.wallet_address || "").slice(0, 14) + "…", amount: Number(d.amount), status: d.status, positive: false })),
        ...((tin.data || []) as any[]).map((d) => ({ id: `ti-${d.id}`, when: d.created_at, kind: "transfer_in" as const, title: `Received ${d.currency}`, subtitle: `From ${d.sender_bloom_id}`, amount: Number(d.amount), status: d.status, positive: true })),
        ...((tout.data || []) as any[]).map((d) => ({ id: `to-${d.id}`, when: d.created_at, kind: "transfer_out" as const, title: `Sent ${d.currency}`, subtitle: `To ${d.recipient_bloom_id}`, amount: Number(d.amount), status: d.status, positive: false })),
        ...((tx.data || []) as any[]).map((d) => ({ id: `t-${d.id}`, when: d.created_at, kind: "transaction" as const, title: d.description || d.type, subtitle: d.type, amount: Number(d.amount), status: "completed", positive: ["deposit","profit","referral"].includes(d.type) })),
      ].sort((a, b) => +new Date(b.when) - +new Date(a.when));
      setRows(merged);
      setLoading(false);
    })();
  }, []);

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Activity</h1>
        <div className="rounded-3xl bg-card shadow-md p-2 sm:p-3">
          {loading && <p className="p-8 text-center text-muted-foreground text-sm">Loading…</p>}
          {!loading && rows.length === 0 && <p className="p-8 text-center text-muted-foreground text-sm">No activity yet.</p>}
          <ul className="divide-y divide-border/50">
            {rows.map((r) => {
              const Icon = iconFor(r.kind);
              return (
                <li key={r.id} className="flex items-center gap-3 px-3 py-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${r.positive ? "bg-accent text-primary" : "bg-muted text-foreground/70"}`}><Icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{r.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{r.subtitle} · {formatDistanceToNow(new Date(r.when), { addSuffix: true })}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold num-tabular ${r.positive ? "text-success" : "text-foreground"}`}>{r.positive ? "+" : "-"}{r.amount}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{r.status}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </AppShell>
  );
}