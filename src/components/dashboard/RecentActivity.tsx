import { ArrowDownLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { fmtUSD } from "@/lib/format";
import { formatDistanceToNow } from "date-fns";

interface Tx {
  id: string;
  type: string;
  amount: number;
  description?: string | null;
  created_at?: string | null;
}

const iconMap: Record<string, any> = {
  deposit: ArrowDownLeft,
  withdrawal: ArrowUpRight,
  investment: Sparkles,
  profit: Sparkles,
  referral: Sparkles,
  premium: Sparkles,
};

export default function RecentActivity({ items }: { items: Tx[] }) {
  if (!items.length) {
    return (
      <div className="text-center py-10 text-muted-foreground text-sm">
        Your activity will appear here.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border">
      {items.map((tx) => {
        const Icon = iconMap[tx.type] || Sparkles;
        const positive = ["deposit", "profit", "referral"].includes(tx.type);
        return (
          <li key={tx.id} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${positive ? "bg-accent text-primary" : "bg-muted text-foreground/70"}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold capitalize truncate">{tx.description || tx.type}</p>
                <p className="text-[11px] text-muted-foreground">
                  {tx.created_at && formatDistanceToNow(new Date(tx.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
            <p className={`text-sm font-bold num-tabular ${positive ? "text-success" : "text-foreground"}`}>
              {positive ? "+" : "-"}{fmtUSD(Math.abs(tx.amount))}
            </p>
          </li>
        );
      })}
    </ul>
  );
}