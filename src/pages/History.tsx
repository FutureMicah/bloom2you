import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { fmtUSD } from "@/lib/format";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, CandlestickChart } from "lucide-react";

interface Item { id: string; kind: string; title: string; subtitle: string; amount: string; positive: boolean; date: string; }

export default function History() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    (async () => {
      const [trades, swaps, deps, withs] = await Promise.all([
        supabase.from("trades").select("*").order("executed_at", { ascending: false }).limit(50),
        supabase.from("swaps").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("deposits").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      const all: Item[] = [];
      (trades.data || []).forEach((t: any) => all.push({
        id: "t" + t.id, kind: "trade", title: `${t.side === "buy" ? "Bought" : "Sold"} ${t.pair}`,
        subtitle: `${Number(t.amount).toFixed(6)} @ ${fmtUSD(Number(t.price))}`,
        amount: fmtUSD(Number(t.amount) * Number(t.price)), positive: t.side === "buy", date: t.executed_at,
      }));
      (swaps.data || []).forEach((s: any) => all.push({
        id: "s" + s.id, kind: "swap", title: `Swap ${s.from_asset} -> ${s.to_asset}`,
        subtitle: `${Number(s.from_amount).toFixed(4)} ${s.from_asset}`,
        amount: `${Number(s.to_amount).toFixed(4)} ${s.to_asset}`, positive: true, date: s.created_at,
      }));
      (deps.data || []).forEach((d: any) => all.push({
        id: "d" + d.id, kind: "deposit", title: `Deposit ${d.asset_symbol || ""}`,
        subtitle: d.status, amount: fmtUSD(Number(d.amount)), positive: true, date: d.created_at,
      }));
      (withs.data || []).forEach((w: any) => all.push({
        id: "w" + w.id, kind: "withdrawal", title: `Withdraw ${w.asset_symbol || ""}`,
        subtitle: w.status, amount: fmtUSD(Number(w.amount)), positive: false, date: w.created_at,
      }));
      all.sort((a, b) => +new Date(b.date) - +new Date(a.date));
      setItems(all);
    })();
  }, []);

  const Icon = ({ k }: { k: string }) => {
    if (k === "trade") return <CandlestickChart className="h-4 w-4" />;
    if (k === "swap") return <ArrowLeftRight className="h-4 w-4" />;
    if (k === "deposit") return <ArrowDownLeft className="h-4 w-4" />;
    return <ArrowUpRight className="h-4 w-4" />;
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold">History</h1>
        <div className="rounded-3xl bg-card shadow-md divide-y divide-border/50">
          {items.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No activity yet</p>}
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-3 px-5 py-4">
              <span className={`h-9 w-9 grid place-items-center rounded-full ${it.positive ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}>
                <Icon k={it.kind} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{it.title}</p>
                <p className="text-xs text-muted-foreground truncate">{it.subtitle} · {new Date(it.date).toLocaleString()}</p>
              </div>
              <p className={`font-bold num-tabular text-sm ${it.positive ? "text-success" : "text-danger"}`}>{it.positive ? "+" : "-"}{it.amount}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
