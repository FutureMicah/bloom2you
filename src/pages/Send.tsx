import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { useAssets } from "@/lib/marketData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import SuccessDialog from "@/components/bloom/SuccessDialog";

export default function Send() {
  const { data: assets = [] } = useAssets();
  const [asset, setAsset] = useState("BTC");
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [success, setSuccess] = useState<{ amount: string; asset: string } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("wallet_balances").select("asset_symbol, available");
      const map: Record<string, number> = {};
      (data || []).forEach((r: any) => (map[r.asset_symbol] = Number(r.available)));
      setBalances(map);
    })();
  }, [busy]);

  const submit = async () => {
    if (!address || !amount) return toast.error("Fill all fields");
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return; }
    const { error } = await supabase.from("withdrawals").insert({
      user_id: user.id, asset_symbol: asset, amount: Number(amount), wallet_address: address, status: "pending",
    } as any);
    setBusy(false);
    if (error) return toast.error(error.message);
    setSuccess({ amount, asset });
    setAddress(""); setAmount("");
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-3xl font-extrabold">Send</h1>
        <div className="rounded-3xl bg-card shadow-md p-5 space-y-4">
          <div>
            <label className="text-xs text-muted-foreground">Asset</label>
            <select value={asset} onChange={(e) => setAsset(e.target.value)} className="w-full mt-1 rounded-xl bg-muted px-4 py-3 font-semibold outline-none">
              {assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol} — {a.name}</option>)}
            </select>
            <p className="text-xs text-muted-foreground mt-1">Available: <span className="num-tabular text-foreground font-semibold">{(balances[asset] || 0).toFixed(8)}</span></p>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Recipient address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x… or bc1…" className="w-full mt-1 rounded-xl bg-muted px-4 py-3 font-mono text-sm outline-none" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Amount</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="0.00" className="w-full mt-1 rounded-xl bg-muted px-4 py-3 font-semibold num-tabular outline-none" />
          </div>
          <button disabled={busy} onClick={submit} className="w-full py-3.5 rounded-2xl bg-foreground text-background font-bold disabled:opacity-50">{busy ? "Sending…" : "Review & Send"}</button>
        </div>
      </div>
      <SuccessDialog
        open={!!success}
        onClose={() => setSuccess(null)}
        title="Sent successfully"
        description={success ? `${success.amount} ${success.asset} is on its way and pending review.` : ""}
      />
    </AppShell>
  );
}
