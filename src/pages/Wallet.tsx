import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAssets, useMarkets } from "@/lib/marketData";
import { fmtUSD, fmtPct } from "@/lib/format";
import HoldingRow from "@/components/wallet/HoldingRow";
import AnimatedNumber from "@/components/bloom/AnimatedNumber";
import { Reveal, Stagger, StaggerItem } from "@/components/bloom/Reveal";
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, CandlestickChart, Eye, EyeOff, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { lazy, Suspense } from "react";

const TokenScene = lazy(() => import("@/components/three/TokenScene"));


export default function Wallet() {
  const nav = useNavigate();
  const { data: assets = [] } = useAssets();
  const ids = assets.map((a) => a.coingecko_id);
  const { data: markets = [] } = useMarkets(ids);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let channel: any;
    let userId: string | null = null;
    const load = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from("wallet_balances")
        .select("asset_symbol, available")
        .eq("user_id", userId);
      const m: Record<string, number> = {};
      (data || []).forEach((r: any) => (m[r.asset_symbol] = Number(r.available)));
      setBalances(m);
    };

    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      userId = user?.id ?? null;
      if (!userId) return;
      await load();
      channel = supabase
        .channel("wallet-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "wallet_balances", filter: `user_id=eq.${userId}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "deposits", filter: `user_id=eq.${userId}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, load)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "transactions", filter: `user_id=eq.${userId}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "internal_transfers", filter: `recipient_id=eq.${userId}` }, load)
        .subscribe();
    })();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, []);

  const holdings = assets
    .map((a) => {
      const m = markets.find((x) => x.id === a.coingecko_id);
      return {
        symbol: a.symbol,
        name: a.name,
        logo: a.logo_url,
        amount: balances[a.symbol] || 0,
        price: m?.current_price || 0,
        change24h: m?.price_change_percentage_24h_in_currency || 0,
        spark: m?.sparkline_in_7d?.price?.slice(-30) || [],
      };
    })
    .sort((a, b) => b.amount * b.price - a.amount * a.price);

  const total = holdings.reduce((s, h) => s + h.amount * h.price, 0);
  const change24h = holdings.reduce((s, h) => s + h.amount * h.price * (h.change24h / 100), 0);
  const changePct = total > 0 ? (change24h / total) * 100 : 0;

  const withBal = holdings.filter((h) => h.amount > 0);
  const top = withBal.length > 0 ? withBal : holdings.slice(0, 6);

  const tiles = [
    { icon: Plus, label: "Deposit", to: "/deposits" },
    { icon: ArrowUpFromLine, label: "Withdraw", to: "/withdrawals" },
    { icon: ArrowLeftRight, label: "Swap", to: "/swap" },
    { icon: CandlestickChart, label: "Trade", to: "/trade" },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-card shadow-md p-6 sm:p-8 glow-border">
          <Suspense fallback={null}>
            <TokenScene className="absolute -right-6 -top-10 h-44 w-44 sm:h-56 sm:w-56 opacity-90 animate-float-3d" />
          </Suspense>
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Total Balance</p>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight num-tabular mt-2">
                {hidden ? "••••••" : <AnimatedNumber value={total} format={(n) => fmtUSD(n)} />}
              </h1>
              <p className={`mt-2 text-sm font-semibold num-tabular ${changePct >= 0 ? "text-success" : "text-danger"}`}>
                {hidden ? "•••" : `${fmtUSD(change24h)} (${fmtPct(changePct)}) · 24h`}
              </p>
            </div>
            <button onClick={() => setHidden((v) => !v)} className="h-10 w-10 grid place-items-center rounded-full bg-muted hover:bg-accent transition-colors press" aria-label="Toggle balance">
              {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Stagger className="grid grid-cols-4 gap-2 sm:gap-3 mt-6">
            {tiles.map((t) => (
              <StaggerItem key={t.label}>
                <button
                  onClick={() => nav(t.to)}
                  className="w-full flex flex-col items-center gap-2 rounded-2xl bg-muted/50 hover:bg-accent transition-all p-3 group press tilt-3d"
                >
                  <span className="h-10 w-10 grid place-items-center rounded-full bg-foreground text-background group-hover:scale-110 group-hover:-rotate-6 transition-transform">
                    <t.icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-xs font-semibold">{t.label}</span>
                </button>
              </StaggerItem>
            ))}
          </Stagger>
        </motion.section>

        <Reveal direction="up" delay={0.05}>
          <section className="rounded-3xl bg-card shadow-md p-2 sm:p-3">
            <div className="flex items-center justify-between px-4 pt-3 pb-2">
              <h2 className="text-base font-bold">Your assets</h2>
              <button onClick={() => nav("/markets")} className="text-xs font-semibold text-primary story-link">See all →</button>
            </div>
            <Stagger className="divide-y divide-border/50">
              {top.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">Loading…</p>}
              {top.map((h) => (
                <StaggerItem key={h.symbol}>
                  <HoldingRow h={h} />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        </Reveal>

      </div>
    </AppShell>
  );
}