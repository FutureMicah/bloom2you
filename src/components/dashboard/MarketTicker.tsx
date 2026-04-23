import { useEffect, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { fmtUSD, fmtPct } from "@/lib/format";

interface Asset {
  symbol: string;
  name: string;
  price: number;
  change: number;
}

const seeds: Asset[] = [
  { symbol: "BTC", name: "Bitcoin", price: 67432, change: 2.1 },
  { symbol: "ETH", name: "Ethereum", price: 3421, change: 1.4 },
  { symbol: "SOL", name: "Solana", price: 178.9, change: 5.6 },
  { symbol: "USDT", name: "Tether", price: 1.0, change: 0.01 },
  { symbol: "BNB", name: "BNB", price: 612, change: -0.8 },
  { symbol: "ADA", name: "Cardano", price: 0.59, change: 3.2 },
  { symbol: "XRP", name: "XRP", price: 0.61, change: -1.1 },
  { symbol: "AVAX", name: "Avalanche", price: 38.4, change: 2.9 },
  { symbol: "DOT", name: "Polkadot", price: 7.21, change: -2.3 },
  { symbol: "LINK", name: "Chainlink", price: 17.8, change: 4.5 },
];

export default function MarketTicker() {
  const [assets, setAssets] = useState<Asset[]>(seeds);

  useEffect(() => {
    const t = setInterval(() => {
      setAssets((prev) =>
        prev.map((a) => {
          const drift = (Math.random() - 0.5) * (a.price * 0.005);
          const newPrice = Math.max(0.0001, a.price + drift);
          const change = a.change + (Math.random() - 0.5) * 0.4;
          return { ...a, price: newPrice, change };
        }),
      );
    }, 2200);
    return () => clearInterval(t);
  }, []);

  const items = [...assets, ...assets];

  return (
    <div className="relative overflow-hidden border-y border-border bg-card/60 backdrop-blur-md">
      <div className="flex marquee whitespace-nowrap py-2.5">
        {items.map((a, i) => (
          <div key={i} className="flex items-center gap-2 px-5 text-sm">
            <span className="font-bold tracking-tight">{a.symbol}</span>
            <span className="num-tabular text-muted-foreground">{fmtUSD(a.price, { maximumFractionDigits: a.price > 100 ? 2 : 4 })}</span>
            <span className={`inline-flex items-center gap-0.5 text-xs font-semibold num-tabular ${a.change >= 0 ? "text-success" : "text-danger"}`}>
              {a.change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {fmtPct(a.change)}
            </span>
            <span className="h-4 w-px bg-border ml-3" />
          </div>
        ))}
      </div>
    </div>
  );
}