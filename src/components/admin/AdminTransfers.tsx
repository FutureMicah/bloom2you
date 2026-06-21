import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ArrowRightLeft, Check, X } from "lucide-react";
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
    const { error } = await (supabase as any)
      .from("internal_transfers")
      .update({ status, admin_note: adminNotes[id] || null })
      .eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: `Transfer ${status}` });
    setAdminNotes((p) => { const n = { ...p }; delete n[id]; return n; });
    load();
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
                        <div className="flex flex-col gap-1 min-w-[200px]">
                          <Input
                            placeholder="Optional note to sender"
                            value={adminNotes[r.id] || ""}
                            onChange={(e) => setAdminNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                            className="h-7 text-xs"
                          />
                          <div className="flex gap-1">
                            <Button size="sm" className="h-7 flex-1" onClick={() => decide(r.id, "approved")}>
                              <Check className="w-3 h-3 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" className="h-7 flex-1" onClick={() => decide(r.id, "rejected")}>
                              <X className="w-3 h-3 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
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
    </motion.div>
  );
};

export default AdminTransfers;