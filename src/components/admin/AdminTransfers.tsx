import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ArrowRightLeft, Check, X, Eye, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

interface Row {
  id: string;
  sender_id: string;
  recipient_id: string;
  recipient_bloom_id: string;
  amount: number;
  currency: string;
  status: string;
  note: string | null;
  admin_note: string | null;
  created_at: string;
  sender?: { full_name: string | null; bloom_id: string | null };
  recipient?: { full_name: string | null };
}

const AdminTransfers = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<string>("pending");
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<Row | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [balances, setBalances] = useState<{ sender?: number; recipient?: number }>({});

  const load = async () => {
    const { data, error } = await (supabase as any)
      .from("internal_transfers")
      .select("*, sender:profiles!internal_transfers_sender_id_fkey(full_name, bloom_id), recipient:profiles!internal_transfers_recipient_id_fkey(full_name)")
      .order("created_at", { ascending: false });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    setRows(((data as Row[]) || []));
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("admin-transfers")
      .on("postgres_changes", { event: "*", schema: "public", table: "internal_transfers" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const decide = async (id: string, status: "approved" | "rejected") => {
    setBusy(id);
    const { error } = await (supabase as any)
      .from("internal_transfers")
      .update({ status, admin_note: adminNotes[id] || null })
      .eq("id", id);
    setBusy(null);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: status === "approved" ? "Transfer approved · balances credited atomically" : "Transfer rejected" });
    setAdminNotes((p) => { const n = { ...p }; delete n[id]; return n; });
    setDetail(null);
    load();
  };

  const openDetail = async (r: Row) => {
    setDetail(r);
    const { data } = await (supabase as any)
      .from("profiles")
      .select("id, balance")
      .in("id", [r.sender_id, r.recipient_id]);
    const map: any = {};
    (data || []).forEach((p: any) => {
      if (p.id === r.sender_id) map.sender = Number(p.balance || 0);
      if (p.id === r.recipient_id) map.recipient = Number(p.balance || 0);
    });
    setBalances(map);
  };

  const filtered = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-6 h-6 text-primary" />
              <CardTitle className="text-2xl">Bloom Transfers</CardTitle>
            </div>
            <div className="flex gap-1">
              {["pending", "approved", "rejected", "all"].map((s) => (
                <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>
                  {s} ({s === "all" ? rows.length : rows.filter((r) => r.status === s).length})
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{new Date(r.created_at).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{r.sender?.full_name || "—"}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">{r.sender?.bloom_id}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{r.recipient?.full_name || "—"}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">{r.recipient_bloom_id}</div>
                    </TableCell>
                    <TableCell className="font-bold">${Number(r.amount).toFixed(2)} {r.currency}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {r.status === "pending" ? (
                        <Button size="sm" variant="outline" onClick={() => openDetail(r)}>
                          <Eye className="w-3 h-3 mr-1" /> Review
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">{r.admin_note || "—"}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {filtered.length === 0 && <p className="text-center py-8 text-muted-foreground text-sm">No transfers</p>}
          </div>
        </CardContent>
      </Card>

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Transfer review</SheetTitle>
          </SheetHeader>
          {detail && (
            <div className="mt-6 space-y-5 text-sm">
              <div className="rounded-xl bg-muted/40 p-4 space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">From</p>
                  <p className="font-semibold">{detail.sender?.full_name || "—"}</p>
                  <p className="font-mono text-xs text-muted-foreground">{detail.sender?.bloom_id}</p>
                  <p className="text-xs mt-1">Current balance: <span className="font-semibold">${(balances.sender ?? 0).toFixed(2)}</span></p>
                </div>
                <div className="border-t border-border/60 pt-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">To</p>
                  <p className="font-semibold">{detail.recipient?.full_name || "—"}</p>
                  <p className="font-mono text-xs text-muted-foreground">{detail.recipient_bloom_id}</p>
                  <p className="text-xs mt-1">Current balance: <span className="font-semibold">${(balances.recipient ?? 0).toFixed(2)}</span></p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-muted-foreground">Amount</p><p className="font-bold text-lg">${Number(detail.amount).toFixed(2)} {detail.currency}</p></div>
                <div><p className="text-xs text-muted-foreground">Requested</p><p className="text-xs">{new Date(detail.created_at).toLocaleString()}</p></div>
                <div className="col-span-2"><p className="text-xs text-muted-foreground">Transaction ID</p><p className="font-mono text-xs break-all">{detail.id}</p></div>
                {detail.note && <div className="col-span-2"><p className="text-xs text-muted-foreground">Sender note</p><p>{detail.note}</p></div>}
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Admin note (optional)</label>
                <Input
                  placeholder="Reason shown to sender"
                  value={adminNotes[detail.id] || ""}
                  onChange={(e) => setAdminNotes((p) => ({ ...p, [detail.id]: e.target.value }))}
                />
              </div>
              {(balances.sender ?? 0) < Number(detail.amount) && (
                <p className="text-xs text-danger">⚠ Sender balance is below requested amount — approval will fail atomically.</p>
              )}
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Approving locks both accounts, debits the sender, credits the recipient, and notifies both parties — all in one transaction. Any failure rolls the entire operation back.
              </p>
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" disabled={busy === detail.id} onClick={() => decide(detail.id, "approved")}>
                  {busy === detail.id ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />} Approve
                </Button>
                <Button variant="destructive" className="flex-1" disabled={busy === detail.id} onClick={() => decide(detail.id, "rejected")}>
                  <X className="w-4 h-4 mr-2" /> Reject
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </motion.div>
  );
};

export default AdminTransfers;