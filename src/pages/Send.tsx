import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { useAssets } from "@/lib/marketData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import SuccessDialog from "@/components/bloom/SuccessDialog";
import { validateWalletAddress, getAddressExample } from "@/lib/walletValidation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function Send() {
  const { data: assets = [] } = useAssets();
  const [asset, setAsset] = useState("BTC");
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [success, setSuccess] = useState<{ amount: string; asset: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("wallet_balances").select("asset_symbol, available").eq("user_id", user.id);
      const map: Record<string, number> = {};
      (data || []).forEach((r: any) => (map[r.asset_symbol] = Number(r.available)));
      setBalances(map);
    })();
  }, [busy]);

  useEffect(() => {
    if (!address) { setAddressError(null); return; }
    const v = validateWalletAddress(address, asset);
    setAddressError(v.isValid ? null : v.error || "Invalid address");
  }, [address, asset]);

  const openConfirm = async () => {
    if (!address || !amount) return toast.error("Fill all fields");
    const v = validateWalletAddress(address, asset);
    if (!v.isValid) return toast.error(v.error || "Invalid address");
    if (Number(amount) <= 0) return toast.error("Amount must be positive");
    if ((balances[asset] || 0) < Number(amount)) return toast.error("Insufficient balance");
    // check blacklist
    const { data: blk } = await (supabase as any).from("address_blacklist").select("id").eq("address", address.trim()).limit(1);
    if (blk && blk.length) return toast.error("This address is blocked by admin");
    setConfirmOpen(true);
  };

  const submit = async () => {
    setBusy(true);
    setConfirmOpen(false);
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
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={getAddressExample(asset)} className={`w-full mt-1 rounded-xl bg-muted px-4 py-3 font-mono text-sm outline-none ${addressError ? "ring-2 ring-danger" : ""}`} />
            {addressError && <p className="text-[11px] text-danger mt-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />{addressError}</p>}
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Amount</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="0.00" className="w-full mt-1 rounded-xl bg-muted px-4 py-3 font-semibold num-tabular outline-none" />
          </div>
          <button disabled={busy} onClick={openConfirm} className="w-full py-3.5 rounded-2xl bg-foreground text-background font-bold disabled:opacity-50">{busy ? "Sending…" : "Review & Send"}</button>
        </div>
      </div>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm withdrawal</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Asset</span><span className="font-semibold">{asset}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-semibold num-tabular">{amount} {asset}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Recipient</span><span className="font-mono text-xs break-all text-right">{address}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Available after</span><span className="num-tabular">{Math.max(0, (balances[asset] || 0) - Number(amount || 0)).toFixed(8)} {asset}</span></div>
            <p className="text-[11px] text-muted-foreground pt-2">Withdrawal will be reviewed by admin before broadcast. Double-check the address — crypto transactions are irreversible.</p>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={submit} disabled={busy} className="flex-1">Confirm & Send</Button>
          </div>
        </DialogContent>
      </Dialog>
      <SuccessDialog
        open={!!success}
        onClose={() => setSuccess(null)}
        title="Sent successfully"
        description={success ? `${success.amount} ${success.asset} is on its way and pending review.` : ""}
      />
    </AppShell>
  );
}
