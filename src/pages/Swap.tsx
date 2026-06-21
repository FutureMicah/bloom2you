import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { useAssets } from "@/lib/marketData";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownUp } from "lucide-react";
import { toast } from "sonner";
import { fmtUSD } from "@/lib/format";
import SuccessDialog from "@/components/bloom/SuccessDialog";
import PremiumGate from "@/components/bloom/PremiumGate";

export default function Swap() {
  const { data: assets = [] } = useAssets();
  const [from, setFrom] = useState("USDT");
  const [to, setTo] = useState("BTC");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<{ rate: number; toAmount: number; fee: number; fromUSD: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [success, setSuccess] = useState<{ from: string; to: string; fromAmount: string; toAmount: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("wallet_balances").select("asset_symbol, available");
      const map: Record<string, number> = {};
      (data || []).forEach((r: any) => (map[r.asset_symbol] = Number(r.available)));
      setBalances(map);
    })();
  }, [busy]);

  useEffect(() => {
    if (!amount || Number(amount) <= 0 || from === to) { setQuote(null); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.functions.invoke("execute-swap", { body: { from, to, fromAmount: Number(amount), quoteOnly: true } });
      if (data && !data.error) setQuote(data);
    }, 400);
    return () => clearTimeout(t);
  }, [from, to, amount]);

  const flip = () => { const f = from; setFrom(to); setTo(f); };

  const submit = async () => {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("execute-swap", { body: { from, to, fromAmount: Number(amount) } });
    setBusy(false);
    if (error || data?.error) return toast.error(data?.error || "Swap failed");
    setSuccess({ from, to, fromAmount: amount, toAmount: data.toAmount });
    setAmount("");
  };

  return (
    <AppShell>
      <PremiumGate feature="Advanced Trading">
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-3xl font-extrabold">Swap</h1>
        <div className="rounded-3xl bg-card shadow-md p-4 space-y-2">
          <div className="rounded-2xl bg-muted/60 p-4">
            <div className="flex justify-between text-xs text-muted-foreground"><span>You pay</span><span>Bal: {(balances[from] || 0).toFixed(4)}</span></div>
            <div className="flex items-center gap-3 mt-2">
              <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.0" type="number" className="flex-1 bg-transparent text-3xl font-extrabold outline-none num-tabular" />
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="bg-card rounded-full px-4 py-2 font-bold text-sm border-0 outline-none shadow-sm">
                {assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-center -my-2 relative z-10">
            <button onClick={flip} className="h-9 w-9 grid place-items-center rounded-full bg-foreground text-background hover:scale-110 transition-transform"><ArrowDownUp className="h-4 w-4" /></button>
          </div>
          <div className="rounded-2xl bg-muted/60 p-4">
            <div className="flex justify-between text-xs text-muted-foreground"><span>You receive</span><span>Bal: {(balances[to] || 0).toFixed(4)}</span></div>
            <div className="flex items-center gap-3 mt-2">
              <p className="flex-1 text-3xl font-extrabold num-tabular text-muted-foreground">{quote ? quote.toAmount.toFixed(6) : "0.0"}</p>
              <select value={to} onChange={(e) => setTo(e.target.value)} className="bg-card rounded-full px-4 py-2 font-bold text-sm border-0 outline-none shadow-sm">
                {assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol}</option>)}
              </select>
            </div>
          </div>
          {quote && (
            <div className="px-4 pt-3 text-xs text-muted-foreground space-y-1">
              <div className="flex justify-between"><span>Rate</span><span className="num-tabular text-foreground font-semibold">1 {from} = {quote.rate.toFixed(8)} {to}</span></div>
              <div className="flex justify-between"><span>Fee (0.5%)</span><span className="num-tabular">{quote.fee.toFixed(8)} {to}</span></div>
              <div className="flex justify-between"><span>Value</span><span className="num-tabular">{fmtUSD(Number(amount) * quote.fromUSD)}</span></div>
            </div>
          )}
          <button disabled={busy || !quote || from === to} onClick={submit} className="w-full mt-3 py-4 rounded-2xl bg-foreground text-background font-bold disabled:opacity-50">
            {busy ? "Swapping…" : from === to ? "Select different assets" : "Swap"}
          </button>
        </div>
      </div>
      <SuccessDialog
        open={!!success}
        onClose={() => setSuccess(null)}
        title="Swap complete"
        description={success ? `You received ${success.toAmount.toFixed(6)} ${success.to} for ${success.fromAmount} ${success.from}.` : ""}
      />
      </PremiumGate>
    </AppShell>
  );
}