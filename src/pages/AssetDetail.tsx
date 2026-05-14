import { useParams, Link, useNavigate } from "react-router-dom";
import AppShell from "@/components/bloom/AppShell";
import { useAssets, useMarkets, useChart } from "@/lib/marketData";
import { fmtUSD, fmtPct, fmtCompact } from "@/lib/format";
import PriceChart from "@/components/exchange/PriceChart";
import { useState } from "react";
import { ArrowLeft, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight } from "lucide-react";

const RANGES = [
  { d: "1", label: "1D" }, { d: "7", label: "1W" }, { d: "30", label: "1M" },
  { d: "90", label: "3M" }, { d: "365", label: "1Y" },
];

export default function AssetDetail() {
  const { symbol } = useParams();
  const nav = useNavigate();
  const [range, setRange] = useState("7");
  const { data: assets = [] } = useAssets();
  const asset = assets.find((a) => a.symbol === symbol?.toUpperCase());
  const { data: markets = [] } = useMarkets(asset ? [asset.coingecko_id] : []);
  const m = markets[0];
  const { data: chart = [], isLoading } = useChart(asset?.coingecko_id || "", range);

  if (!asset) return <AppShell><p className="text-muted-foreground">Asset not found.</p></AppShell>;
  const ch = m?.price_change_percentage_24h_in_currency || 0;

  return (
    <AppShell>
      <div className="space-y-5">
        <button onClick={() => nav(-1)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back</button>
        <section className="rounded-3xl bg-card shadow-md p-6 sm:p-8">
          <div className="flex items-center gap-4">
            {asset.logo_url && <img src={asset.logo_url} alt="" className="h-12 w-12 rounded-full" />}
            <div>
              <h1 className="text-2xl font-extrabold">{asset.name} <span className="text-muted-foreground font-semibold">{asset.symbol}</span></h1>
              <p className="text-xs text-muted-foreground">{asset.network}</p>
            </div>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <p className="text-4xl font-extrabold num-tabular">{m ? fmtUSD(m.current_price) : "—"}</p>
            <p className={`text-base font-bold num-tabular ${ch >= 0 ? "text-success" : "text-danger"}`}>{fmtPct(ch)}</p>
          </div>
          <div className="mt-5 inline-flex rounded-full bg-muted p-1">
            {RANGES.map((r) => (
              <button key={r.d} onClick={() => setRange(r.d)} className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all ${range === r.d ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{r.label}</button>
            ))}
          </div>
          <div className="mt-4 min-h-[400px]">
            {isLoading ? <p className="text-center text-sm text-muted-foreground py-20">Loading chart…</p> : <PriceChart data={chart} type="candles" />}
          </div>
        </section>
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to={`/trade/${asset.symbol}-USDT`} className="rounded-2xl bg-foreground text-background p-4 hover:opacity-90 transition-opacity"><p className="text-xs opacity-70">Action</p><p className="font-bold mt-1">Trade</p></Link>
          <Link to="/swap" className="rounded-2xl bg-card shadow-sm p-4 hover:shadow-md transition-all"><ArrowLeftRight className="h-5 w-5 text-primary" /><p className="font-bold mt-1 text-sm">Swap</p></Link>
          <Link to="/receive" className="rounded-2xl bg-card shadow-sm p-4 hover:shadow-md transition-all"><ArrowDownToLine className="h-5 w-5 text-primary" /><p className="font-bold mt-1 text-sm">Receive</p></Link>
          <Link to="/send" className="rounded-2xl bg-card shadow-sm p-4 hover:shadow-md transition-all"><ArrowUpFromLine className="h-5 w-5 text-primary" /><p className="font-bold mt-1 text-sm">Send</p></Link>
        </section>
        {m && (
          <section className="rounded-3xl bg-card shadow-md p-6 grid grid-cols-2 sm:grid-cols-3 gap-5">
            <div><p className="text-xs uppercase text-muted-foreground tracking-wider">Market Cap</p><p className="font-bold num-tabular mt-1">{fmtCompact(m.market_cap)}</p></div>
            <div><p className="text-xs uppercase text-muted-foreground tracking-wider">24h Volume</p><p className="font-bold num-tabular mt-1">{fmtCompact(m.total_volume)}</p></div>
            <div><p className="text-xs uppercase text-muted-foreground tracking-wider">7d Change</p><p className={`font-bold num-tabular mt-1 ${(m.price_change_percentage_7d_in_currency || 0) >= 0 ? "text-success" : "text-danger"}`}>{fmtPct(m.price_change_percentage_7d_in_currency || 0)}</p></div>
          </section>
        )}
      </div>
    </AppShell>
  );
}