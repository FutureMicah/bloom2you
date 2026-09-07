import { useCallback, useEffect, useState, lazy, Suspense } from "react";

const TokenScene = lazy(() => import("@/components/three/TokenScene"));
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SuccessDialog from "@/components/bloom/SuccessDialog";
import { toast } from "sonner";
import { fmtUSD } from "@/lib/format";
import { ShieldCheck, TrendingUp, Timer, Percent, Loader2 } from "lucide-react";

type Plan = {
  id: string; name: string; description: string | null; min_amount: number; max_amount: number;
  roi_percent: number; duration_days: number; risk_level: string; management_fee_pct: number;
  payout_frequency: string; is_featured: boolean; status: boolean;
};

type Position = {
  id: string; amount: number; profit_earned: number | null; status: string;
  start_date: string; end_date: string | null; investment_plans: { name: string; roi_percent: number } | null;
};

export default function Invest() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [balance, setBalance] = useState(0);
  const [active, setActive] = useState<Plan | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: p }, { data: inv }, { data: prof }] = await Promise.all([
      supabase.from("investment_plans").select("*").eq("status", true).order("min_amount"),
      supabase.from("investments").select("id, amount, profit_earned, status, start_date, end_date, investment_plans(name, roi_percent)").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("profiles").select("balance").eq("id", user.id).maybeSingle(),
    ]);
    setPlans((p as any) || []);
    setPositions((inv as any) || []);
    setBalance(Number(prof?.balance || 0));
  }, []);

  useEffect(() => {
    let ch: any;
    (async () => {
      await load();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      ch = supabase.channel("invest-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "investments", filter: `user_id=eq.${user.id}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${user.id}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "investment_plans" }, load)
        .subscribe();
    })();
    return () => { if (ch) supabase.removeChannel(ch); };
  }, [load]);

  const subscribeNow = async () => {
    if (!active) return;
    const n = Number(amount);
    if (!n || n <= 0) return toast.error("Enter a valid amount");
    if (n < active.min_amount) return toast.error(`Minimum for ${active.name} is ${fmtUSD(active.min_amount)}`);
    if (active.max_amount > 0 && n > active.max_amount) return toast.error(`Maximum for ${active.name} is ${fmtUSD(active.max_amount)}`);
    if (n > balance) return toast.error("Insufficient balance — deposit first");
    setBusy(true);
    const { error } = await supabase.rpc("create_investment", { _plan_id: active.id, _amount: n });
    setBusy(false);
    if (error) return toast.error(error.message);
    setActive(null); setAmount("");
    setSuccess(`${fmtUSD(n)} allocated to ${active.name}.`);
    load();
  };

  const projected = (p: Plan, n: number) => n * (p.roi_percent / 100) * (1 - (p.management_fee_pct || 0) / 100);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-3xl bg-gradient-hero text-primary-foreground p-5 sm:p-8 shadow-md">
          <Suspense fallback={null}>
            <TokenScene className="absolute -right-8 -top-10 h-44 w-44 sm:h-56 sm:w-56 opacity-80 animate-float-3d" />
          </Suspense>
          <h1 className="relative text-2xl sm:text-3xl font-extrabold tracking-tight">Crypto Management Packages</h1>
          <p className="text-sm text-primary-foreground/80 mt-2 max-w-md">
            Professionally managed strategies. Capital is allocated from your Bloom balance and returned with profit at maturity.
          </p>
          <div className="grid grid-cols-3 gap-3 mt-6 max-w-md">
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Available</p><p className="text-lg font-extrabold num-tabular">{fmtUSD(balance)}</p></div>
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Packages</p><p className="text-lg font-extrabold num-tabular">{plans.length}</p></div>
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Active</p><p className="text-lg font-extrabold num-tabular">{positions.filter((x) => x.status === "active").length}</p></div>
          </div>
        </header>

        <section>
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Available packages</h2>
          {plans.length === 0 && <p className="text-sm text-muted-foreground rounded-2xl bg-card p-6 shadow-sm">No packages are currently open. Please check back soon.</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {plans.map((p) => (
              <div key={p.id} className={`rounded-2xl bg-card shadow-sm p-5 flex flex-col ${p.is_featured ? "ring-2 ring-primary" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{p.risk_level} risk</p>
                  </div>
                  {p.is_featured && <span className="pill pill-info">Featured</span>}
                </div>
                {p.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-3">{p.description}</p>}
                <p className="text-3xl font-extrabold num-tabular text-success mt-3 flex items-center gap-1">
                  {Number(p.roi_percent).toFixed(2)}%<span className="text-xs font-semibold text-muted-foreground">ROI</span>
                </p>
                <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5"><Timer className="h-3 w-3" />{p.duration_days} days · {String(p.payout_frequency).replace(/_/g, " ")}</p>
                  <p className="flex items-center gap-1.5"><TrendingUp className="h-3 w-3" />{fmtUSD(p.min_amount)} – {p.max_amount > 0 ? fmtUSD(p.max_amount) : "no cap"}</p>
                  <p className="flex items-center gap-1.5"><Percent className="h-3 w-3" />{Number(p.management_fee_pct || 0)}% management fee</p>
                </div>
                <Button className="w-full mt-4" onClick={() => { setActive(p); setAmount(String(p.min_amount)); }}>Select package</Button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Your positions</h2>
          <div className="rounded-2xl bg-card shadow-sm divide-y divide-border/50">
            {positions.length === 0 && <p className="p-6 text-sm text-muted-foreground text-center">No active packages yet.</p>}
            {positions.map((x) => (
              <div key={x.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{x.investment_plans?.name || "Package"}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(x.start_date).toLocaleDateString()} → {x.end_date ? new Date(x.end_date).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold num-tabular text-sm">{fmtUSD(Number(x.amount))}</p>
                  <p className="text-[11px] text-success num-tabular">+{fmtUSD(Number(x.profit_earned || 0))} · {x.status}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{active?.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl bg-muted p-4 flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground">Projected ROI</p><p className="text-2xl font-extrabold text-success num-tabular">{Number(active?.roi_percent || 0).toFixed(2)}%</p></div>
              <div className="text-right"><p className="text-xs text-muted-foreground">Term</p><p className="font-bold num-tabular">{active?.duration_days}d</p></div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Amount (USD)</label>
              <Input value={amount} type="number" onChange={(e) => setAmount(e.target.value)} placeholder={`Min ${active?.min_amount}`} />
              <p className="text-[11px] text-muted-foreground">Balance {fmtUSD(balance)} · Projected profit {active ? fmtUSD(projected(active, Number(amount) || 0)) : "$0.00"}</p>
            </div>
            <p className="text-[11px] text-muted-foreground flex gap-1.5"><ShieldCheck className="h-3.5 w-3.5 shrink-0" />Funds are locked for the full term and monitored by the Bloom management desk.</p>
            <Button className="w-full" disabled={busy} onClick={subscribeNow}>
              {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Allocating…</> : "Confirm allocation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SuccessDialog open={!!success} onClose={() => setSuccess(null)} title="Package activated" description={success || ""} />
    </AppShell>
  );
}
