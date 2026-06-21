import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import AppShell from "@/components/bloom/AppShell";
import { useAssets, useMarkets, useChart } from "@/lib/marketData";
import { fmtUSD, fmtPct } from "@/lib/format";
import PriceChart from "@/components/exchange/PriceChart";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import SuccessDialog from "@/components/bloom/SuccessDialog";
import PremiumGate from "@/components/bloom/PremiumGate";

export default function Trade() {
  const { pair: routePair } = useParams();
  const { data: assets = [] } = useAssets();
  const tradeable = assets.filter((a) => a.symbol !== "USDT");
  const initial = routePair?.replace("-USDT", "") || "BTC";
  const [base, setBase] = useState(initial);
  const quote = "USDT";
  const asset = assets.find((a) => a.symbol === base);
  const { data: markets = [] } = useMarkets(asset ? [asset.coingecko_id] : []);
  const { data: chart = [] } = useChart(asset?.coingecko_id || "", "1");
  const m = markets[0];
  const livePrice = m?.current_price || 0;

  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"market" | "limit">("market");
  const [amount, setAmount] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [success, setSuccess] = useState<null | { side: "buy" | "sell"; amount: string; base: string; filled: boolean }>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("wallet_balances").select("asset_symbol, available");
      const map: Record<string, number> = {};
      (data || []).forEach((r: any) => (map[r.asset_symbol] = Number(r.available)));
      setBalances(map);
    })();
  }, [busy]);

  const submit = async () => {
    if (!amount || Number(amount) <= 0) return toast.error("Enter amount");
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("execute-order", {
      body: { base, quote, side, type, amount: Number(amount), price: type === "limit" ? Number(price) : undefined },
    });
    setBusy(false);
    if (error || data?.error) return toast.error(data?.error || error?.message || "Order failed");
    setSuccess({ side, amount, base, filled: !!data.filled });
    setAmount(""); setPrice("");
  };

  const cost = Number(amount || 0) * (type === "market" ? livePrice : Number(price || 0));
  const baseBal = balances[base] || 0;
  const quoteBal = balances[quote] || 0;

  return (
    <AppShell>
      <PremiumGate feature="Advanced Trading">
      <div className="grid lg:grid-cols-[1fr_360px] gap-4 lg:gap-5">
        <div className="space-y-4 lg:space-y-5">
          <section className="rounded-3xl bg-card shadow-md p-3 sm:p-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <select value={base} onChange={(e) => setBase(e.target.value)} className="bg-muted rounded-xl px-3 py-2 font-bold text-sm border-0 outline-none">
                  {tradeable.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol}/USDT</option>)}
                </select>
                {m && <p className="text-lg sm:text-2xl font-extrabold num-tabular">{fmtUSD(livePrice)}</p>}
                {m && <p className={`text-xs sm:text-sm font-bold num-tabular ${(m.price_change_percentage_24h_in_currency || 0) >= 0 ? "text-success" : "text-danger"}`}>{fmtPct(m.price_change_percentage_24h_in_currency || 0)}</p>}
              </div>
            </div>
            <div className="mt-4 min-h-[280px] sm:min-h-[400px]"><PriceChart data={chart} type="candles" /></div>
          </section>
        </div>
        <aside className="rounded-3xl bg-card shadow-md p-4 sm:p-5 space-y-4 h-fit lg:sticky lg:top-5">
          <div className="grid grid-cols-2 rounded-full bg-muted p-1">
            <button onClick={() => setSide("buy")} className={`py-2 text-sm font-bold rounded-full transition-all ${side === "buy" ? "bg-success text-success-foreground shadow-sm" : "text-muted-foreground"}`}>Buy</button>
            <button onClick={() => setSide("sell")} className={`py-2 text-sm font-bold rounded-full transition-all ${side === "sell" ? "bg-danger text-destructive-foreground shadow-sm" : "text-muted-foreground"}`}>Sell</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["market","limit"] as const).map((t) => (
              <button key={t} onClick={() => setType(t)} className={`py-1.5 text-xs font-semibold rounded-lg transition-colors ${type === t ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}>{t.toUpperCase()}</button>
            ))}
          </div>
          {type === "limit" && (
            <div>
              <label className="text-xs text-muted-foreground">Price (USDT)</label>
              <input value={price} onChange={(e) => setPrice(e.target.value)} type="number" placeholder={livePrice.toString()} className="w-full mt-1 rounded-xl bg-muted px-4 py-3 text-sm font-semibold num-tabular outline-none" />
            </div>
          )}
          <div>
            <label className="text-xs text-muted-foreground">Amount ({base})</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="0.00" className="w-full mt-1 rounded-xl bg-muted px-4 py-3 text-sm font-semibold num-tabular outline-none" />
          </div>
          <div className="text-xs text-muted-foreground space-y-1.5">
            <div className="flex justify-between"><span>Available {side === "buy" ? "USDT" : base}</span><span className="num-tabular font-semibold text-foreground">{(side === "buy" ? quoteBal : baseBal).toFixed(4)}</span></div>
            <div className="flex justify-between"><span>Estimated total</span><span className="num-tabular font-semibold text-foreground">{fmtUSD(cost)}</span></div>
            <div className="flex justify-between"><span>Fee (0.1%)</span><span className="num-tabular">{fmtUSD(cost * 0.001)}</span></div>
          </div>
          <button disabled={busy} onClick={submit} className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all ${side === "buy" ? "bg-success text-success-foreground" : "bg-danger text-destructive-foreground"} disabled:opacity-50`}>
            {busy ? "Processing…" : `${side === "buy" ? "Buy" : "Sell"} ${base}`}
          </button>
        </aside>
      </div>
      <SuccessDialog
        open={!!success}
        onClose={() => setSuccess(null)}
        title={success?.filled ? "Order filled" : "Order placed"}
        description={
          success
            ? success.filled
              ? `You ${success.side === "buy" ? "bought" : "sold"} ${success.amount} ${success.base} at market.`
              : `Your limit order for ${success.amount} ${success.base} is now resting on the book.`
            : ""
        }
      />
      </PremiumGate>
    </AppShell>
  );
}