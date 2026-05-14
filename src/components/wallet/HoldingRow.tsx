import { Link } from "react-router-dom";
import { TrendingDown, TrendingUp } from "lucide-react";
import { fmtUSD, fmtPct } from "@/lib/format";
import Sparkline from "@/components/dashboard/Sparkline";

export interface Holding {
  symbol: string;
  name: string;
  logo?: string | null;
  amount: number;
  price: number;
  change24h: number;
  spark?: number[];
}

export default function HoldingRow({ h }: { h: Holding }) {
  const value = h.amount * h.price;
  const up = h.change24h >= 0;
  return (
    <Link to={`/asset/${h.symbol}`} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl hover:bg-muted/40 transition-colors">
      {h.logo ? (
        <img src={h.logo} alt={h.symbol} className="h-10 w-10 rounded-full bg-muted" loading="lazy" />
      ) : (
        <div className="h-10 w-10 rounded-full bg-gradient-hero text-primary-foreground grid place-items-center text-xs font-bold">{h.symbol.slice(0, 2)}</div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate">{h.name}</p>
        <p className="text-xs text-muted-foreground num-tabular">{h.amount.toFixed(h.amount < 1 ? 6 : 4)} {h.symbol}</p>
      </div>
      {h.spark && h.spark.length > 0 && (
        <div className="hidden sm:block">
          <Sparkline data={h.spark} color={up ? "hsl(var(--success))" : "hsl(var(--danger))"} />
        </div>
      )}
      <div className="text-right">
        <p className="font-bold num-tabular text-sm">{fmtUSD(value)}</p>
        <p className={`text-xs font-semibold num-tabular inline-flex items-center gap-0.5 ${up ? "text-success" : "text-danger"}`}>
          {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {fmtPct(h.change24h || 0)}
        </p>
      </div>
    </Link>
  );
}