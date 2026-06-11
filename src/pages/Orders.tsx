import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { fmtNum, fmtUSD } from "@/lib/format";
import { ClipboardList } from "lucide-react";

type OrderRow = {
  id: string;
  pair: string;
  side: string;
  order_type: string;
  price: number | null;
  amount: number;
  filled: number | null;
  status: string;
  created_at: string;
};

export default function Orders() {
  const [open, setOpen] = useState<OrderRow[]>([]);
  const [history, setHistory] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("orders")
      .select("id, pair, side, order_type, price, amount, filled, status, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    const rows = (data || []) as unknown as OrderRow[];
    setOpen(rows.filter((r) => ["open", "pending", "partial"].includes(r.status?.toLowerCase())));
    setHistory(rows.filter((r) => !["open", "pending", "partial"].includes(r.status?.toLowerCase())));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id: string) => {
    const { error } = await supabase.from("orders").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast({ title: "Cancel failed", description: error.message, variant: "destructive" });
    toast({ title: "Order cancelled" });
    load();
  };

  const Row = ({ o, canCancel }: { o: OrderRow; canCancel?: boolean }) => (
    <tr className="border-b border-border/50 last:border-0 text-sm">
      <td className="py-3 px-3 font-semibold">{o.pair}</td>
      <td className={`py-3 px-3 font-bold ${o.side === "buy" ? "text-success" : "text-danger"}`}>{o.side?.toUpperCase()}</td>
      <td className="py-3 px-3 text-muted-foreground capitalize">{o.order_type}</td>
      <td className="py-3 px-3 num-tabular">{o.price ? fmtUSD(o.price) : "Market"}</td>
      <td className="py-3 px-3 num-tabular">{fmtNum(o.amount, { maximumFractionDigits: 6 })}</td>
      <td className="py-3 px-3 num-tabular">{fmtNum(o.filled || 0, { maximumFractionDigits: 6 })}</td>
      <td className="py-3 px-3"><span className="pill pill-info capitalize">{o.status}</span></td>
      <td className="py-3 px-3 text-right">
        {canCancel && <Button size="sm" variant="outline" onClick={() => cancel(o.id)}>Cancel</Button>}
      </td>
    </tr>
  );

  const Table = ({ rows, canCancel }: { rows: OrderRow[]; canCancel?: boolean }) => (
    <div className="overflow-x-auto rounded-2xl bg-card shadow-sm">
      <table className="w-full min-w-[680px]">
        <thead className="text-[10px] uppercase tracking-widest text-muted-foreground border-b border-border">
          <tr>
            <th className="text-left py-3 px-3">Pair</th>
            <th className="text-left py-3 px-3">Side</th>
            <th className="text-left py-3 px-3">Type</th>
            <th className="text-left py-3 px-3">Price</th>
            <th className="text-left py-3 px-3">Amount</th>
            <th className="text-left py-3 px-3">Filled</th>
            <th className="text-left py-3 px-3">Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {loading && <tr><td colSpan={8} className="py-10 text-center text-muted-foreground">Loading…</td></tr>}
          {!loading && rows.length === 0 && (
            <tr><td colSpan={8} className="py-12 text-center">
              <ClipboardList className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No orders yet</p>
            </td></tr>
          )}
          {rows.map((o) => <Row key={o.id} o={o} canCancel={canCancel} />)}
        </tbody>
      </table>
    </div>
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Orders</h1>
          <p className="text-sm text-muted-foreground mt-1">Track open and completed orders across all markets.</p>
        </header>
        <Tabs defaultValue="open">
          <TabsList>
            <TabsTrigger value="open">Open Orders ({open.length})</TabsTrigger>
            <TabsTrigger value="history">Order History</TabsTrigger>
          </TabsList>
          <TabsContent value="open" className="mt-4"><Table rows={open} canCancel /></TabsContent>
          <TabsContent value="history" className="mt-4"><Table rows={history} /></TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}