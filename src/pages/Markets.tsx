import AppShell from "@/components/bloom/AppShell";
import MarketTicker from "@/components/dashboard/MarketTicker";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import Sparkline from "@/components/dashboard/Sparkline";
import { TrendingDown, TrendingUp, Star } from "lucide-react";
import { fmtUSD, fmtPct } from "@/lib/format";
import { useEffect, useState } from "react";

const seed = [
  { sym: "BTC", name: "Bitcoin", price: 67432, change: 2.1 },
  { sym: "ETH", name: "Ethereum", price: 3421, change: 1.4 },
  { sym: "SOL", name: "Solana", price: 178.9, change: 5.6 },
  { sym: "BNB", name: "BNB", price: 612, change: -0.8 },
  { sym: "ADA", name: "Cardano", price: 0.59, change: 3.2 },
  { sym: "XRP", name: "XRP", price: 0.61, change: -1.1 },
  { sym: "AVAX", name: "Avalanche", price: 38.4, change: 2.9 },
  { sym: "DOT", name: "Polkadot", price: 7.21, change: -2.3 },
  { sym: "LINK", name: "Chainlink", price: 17.8, change: 4.5 },
  { sym: "MATIC", name: "Polygon", price: 0.84, change: 1.8 },
];

const Markets = () => {
  const [rows, setRows] = useState(seed);
  useEffect(() => {
    const t = setInterval(() => setRows(r => r.map(a => ({ ...a, price: a.price * (1 + (Math.random() - 0.5) * 0.005), change: a.change + (Math.random() - 0.5) * 0.3 }))), 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <AppShell>
      <MarketTicker />
      <div className="my-6">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">Markets</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">Live crypto markets</h1>
      </div>
      <div className="surface-card p-6 mb-6">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Bitcoin · 24h</p>
        <PortfolioChart height={260} />
      </div>
      <div className="surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="text-left px-5 py-3 font-semibold">#</th>
              <th className="text-left px-5 py-3 font-semibold">Asset</th>
              <th className="text-right px-5 py-3 font-semibold">Price</th>
              <th className="text-right px-5 py-3 font-semibold">24h</th>
              <th className="text-right px-5 py-3 font-semibold hidden md:table-cell">7d</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) => {
              const spark = Array.from({ length: 12 }, () => Math.random() * 100);
              return (
                <tr key={a.sym} className="border-t border-border hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-4 text-muted-foreground">{i + 1}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-hero text-primary-foreground font-bold text-xs">{a.sym.slice(0,2)}</div>
                      <div><p className="font-semibold">{a.name}</p><p className="text-xs text-muted-foreground">{a.sym}</p></div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right num-tabular font-semibold">{fmtUSD(a.price, { maximumFractionDigits: a.price > 100 ? 2 : 4 })}</td>
                  <td className={`px-5 py-4 text-right num-tabular font-bold ${a.change >= 0 ? "text-success" : "text-danger"}`}>
                    <span className="inline-flex items-center gap-1">{a.change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{fmtPct(a.change)}</span>
                  </td>
                  <td className="px-5 py-4 hidden md:table-cell"><div className="flex justify-end"><Sparkline data={spark} color={a.change >= 0 ? "hsl(var(--primary))" : "hsl(var(--danger))"} /></div></td>
                  <td className="px-5 py-4 text-right"><button className="grid h-8 w-8 place-items-center rounded-lg hover:bg-accent text-muted-foreground"><Star className="h-4 w-4" /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
};
export default Markets;
