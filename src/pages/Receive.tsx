import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { useAssets } from "@/lib/marketData";
import { supabase } from "@/integrations/supabase/client";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import SuccessDialog from "@/components/bloom/SuccessDialog";

function genAddr(symbol: string) {
  const r = crypto.getRandomValues(new Uint8Array(20));
  const hex = Array.from(r).map((b) => b.toString(16).padStart(2, "0")).join("");
  if (symbol === "BTC") return "bc1q" + hex.slice(0, 38);
  if (symbol === "ETH" || symbol === "USDT" || symbol === "USDC") return "0x" + hex;
  return symbol.toLowerCase() + "1" + hex.slice(0, 38);
}

export default function Receive() {
  const { data: assets = [] } = useAssets();
  const [asset, setAsset] = useState("BTC");
  const [address, setAddress] = useState("");
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState<null | { kind: "copied" | "generated" }>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("wallet_addresses").select("address").eq("user_id", user.id).eq("asset_symbol", asset).maybeSingle();
      if (data?.address) { setAddress(data.address); return; }
      const addr = genAddr(asset);
      await supabase.from("wallet_addresses").insert({ user_id: user.id, asset_symbol: asset, address: addr, network: "native" });
      setAddress(addr);
      setSuccess({ kind: "generated" });
    })();
  }, [asset]);

  const copy = () => {
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    setSuccess({ kind: "copied" });
  };

  return (
    <AppShell>
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Receive</h1>
        <div className="rounded-3xl bg-card shadow-md p-4 sm:p-6 space-y-5">
          <div>
            <label className="text-xs text-muted-foreground">Asset</label>
            <select value={asset} onChange={(e) => setAsset(e.target.value)} className="w-full mt-1 rounded-xl bg-muted px-4 py-3 font-semibold outline-none">
              {assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol} — {a.name}</option>)}
            </select>
          </div>
          {address && (
            <>
              <div className="grid place-items-center p-4 sm:p-6 bg-background rounded-2xl">
                <QRCodeSVG value={address} size={180} className="max-w-full h-auto" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Your {asset} address</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl bg-muted px-3 py-3">
                  <p className="flex-1 font-mono text-[10.5px] sm:text-xs break-all leading-snug">{address}</p>
                  <button onClick={copy} className="h-8 w-8 grid place-items-center rounded-lg bg-foreground text-background">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">Send only {asset} to this address. Other assets may be lost.</p>
              </div>
            </>
          )}
        </div>
      </div>
      <SuccessDialog
        open={!!success}
        onClose={() => setSuccess(null)}
        title={success?.kind === "copied" ? "Address copied" : "Address ready"}
        description={
          success?.kind === "copied"
            ? `Your ${asset} address is now on the clipboard. Paste it into the sender's app.`
            : `A fresh ${asset} receiving address has been generated. Share the QR code or address to get paid.`
        }
      />
    </AppShell>
  );
}
