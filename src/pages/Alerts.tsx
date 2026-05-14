import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAssets } from "@/lib/marketData";
import { Bell, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Alerts() {
  const { data: assets = [] } = useAssets();
  const [list, setList] = useState<any[]>([]);
  const [symbol, setSymbol] = useState("BTC");
  const [direction, setDirection] = useState<"above" | "below">("above");
  const [target, setTarget] = useState("");

  const load = async () => {
    const { data } = await supabase.from("price_alerts").select("*").order("created_at", { ascending: false });
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!target || Number(target) <= 0) return toast.error("Enter target price");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("price_alerts").insert({ user_id: user.id, symbol, direction, target_price: Number(target) });
    if (error) return toast.error(error.message);
    toast.success("Alert added");
    setTarget(""); load();
  };

  const remove = async (id: string) => { await supabase.from("price_alerts").delete().eq("id", id); load(); };

  return (
    <AppShell>
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-3xl font-extrabold">Price Alerts</h1>
        <div className="rounded-3xl bg-card shadow-md p-5 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="rounded-xl bg-muted px-3 py-2.5 font-semibold text-sm outline-none">
              {assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol}</option>)}
            </select>
            <select value={direction} onChange={(e) => setDirection(e.target.value as any)} className="rounded-xl bg-muted px-3 py-2.5 font-semibold text-sm outline-none">
              <option value="above">Above</option><option value="below">Below</option>
            </select>
            <input value={target} onChange={(e) => setTarget(e.target.value)} type="number" placeholder="Price USD" className="rounded-xl bg-muted px-3 py-2.5 text-sm outline-none num-tabular sm:col-span-1 col-span-2" />
            <button onClick={add} className="rounded-xl bg-foreground text-background font-bold text-sm py-2.5">Add</button>
          </div>
        </div>
        <div className="rounded-3xl bg-card shadow-md divide-y divide-border/50">
          {list.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No alerts yet</p>}
          {list.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-5 py-4">
              <span className="h-9 w-9 grid place-items-center rounded-full bg-accent text-accent-foreground"><Bell className="h-4 w-4" /></span>
              <p className="flex-1 font-semibold text-sm">{a.symbol} {a.direction} <span className="num-tabular">${Number(a.target_price).toLocaleString()}</span></p>
              <button onClick={() => remove(a.id)} className="h-8 w-8 grid place-items-center rounded-lg hover:bg-danger/10 text-danger"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
