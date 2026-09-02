import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import AppShell from "@/components/bloom/AppShell";
import { useAssets, useMarkets } from "@/lib/marketData";
import { fmtUSD, fmtPct, fmtCompact } from "@/lib/format";
import Sparkline from "@/components/dashboard/Sparkline";
import { Reveal, Stagger, StaggerItem } from "@/components/bloom/Reveal";
import { Search, TrendingDown, TrendingUp } from "lucide-react";

export default function Markets() {
  const { data: assets = [] } = useAssets();
  const ids = assets.map((a) => a.coingecko_id);
  const { data: markets = [], isLoading } = useMarkets(ids);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const map = new Map(markets.map((m) => [m.id, m]));
    return assets
      .map((a) => ({ a, m: map.get(a.coingecko_id) }))
      .filter(({ a }) => !q || a.symbol.toLowerCase().includes(q.toLowerCase()) || a.name.toLowerCase().includes(q.toLowerCase()));
  }, [assets, markets, q]);

  return (
    <AppShell>
      <div className="space-y-4">
        <Reveal direction="up">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Markets</h1>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="live-dot mr-2" />Live prices for {assets.length} crypto assets
              </p>
            </div>
          </div>
        </Reveal>
        <Reveal direction="up" delay={0.05}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Bitcoin, ETH, SOL…"
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-card shadow-sm border border-border focus:ring-2 focus:ring-primary/30 outline-none text-sm transition-shadow focus:shadow-elevated"
            />
          </div>
        </Reveal>
        <div className="rounded-3xl bg-card shadow-md overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr_120px_120px_140px_140px] gap-3 px-5 py-3 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border">
            <span>Asset</span>
            <span className="text-right">Price</span>
            <span className="text-right">24h</span>
            <span className="text-right">Mkt Cap</span>
            <span className="text-right">Last 7d</span>
          </div>
          <Stagger className="divide-y divide-border/50">
            {isLoading && <p className="p-8 text-center text-sm text-muted-foreground">Loading markets…</p>}
            {rows.map(({ a, m }) => {
              const ch = m?.price_change_percentage_24h_in_currency || 0;
              const up = ch >= 0;
              return (
                <StaggerItem key={a.symbol}>
                  <Link to={`/asset/${a.symbol}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_120px_120px_140px_140px] gap-3 items-center px-5 py-3.5 hover:bg-muted/30 transition-colors group">
                    <div className="flex items-center gap-3 min-w-0">
                      {a.logo_url ? <img src={a.logo_url} alt={`${a.name} logo`} className="h-9 w-9 rounded-full bg-muted transition-transform duration-200 group-hover:scale-110" loading="lazy" /> : <div className="h-9 w-9 rounded-full bg-muted" />}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{a.name}</p>
                        <p className="text-[11px] text-muted-foreground uppercase">{a.symbol}</p>
                      </div>
                    </div>
                    <span className="text-right font-bold num-tabular text-sm sm:hidden">{m ? fmtUSD(m.current_price) : "—"}</span>
                    <span className="hidden sm:block text-right font-bold num-tabular text-sm">{m ? fmtUSD(m.current_price) : "—"}</span>
                    <span className={`hidden sm:inline-flex justify-end items-center gap-1 font-semibold text-sm num-tabular ${up ? "text-success" : "text-danger"}`}>
                      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {fmtPct(ch)}
                    </span>
                    <span className="hidden sm:block text-right num-tabular text-sm text-muted-foreground">{m ? fmtCompact(m.market_cap) : "—"}</span>
                    <span className="hidden sm:flex justify-end">
                      {m?.sparkline_in_7d?.price && <Sparkline data={m.sparkline_in_7d.price.slice(-30)} color={up ? "hsl(var(--success))" : "hsl(var(--danger))"} />}
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>

      </div>
    </AppShell>
  );
}