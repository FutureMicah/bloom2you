import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Ban, Trash2, Plus, AlertTriangle } from "lucide-react";
import { Reveal } from "@/components/bloom/Reveal";

interface Entry { id: string; asset_symbol: string; address: string; reason: string | null; created_at: string; }

export default function AdminBlacklist() {
  const [rows, setRows] = useState<Entry[]>([]);
  const [affected, setAffected] = useState<any[]>([]);
  const [asset, setAsset] = useState("BTC");
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");

  const load = async () => {
    const { data } = await (supabase as any).from("address_blacklist").select("*").order("created_at", { ascending: false });
    setRows((data as any) || []);
    const list: any[] = data || [];
    if (list.length) {
      const addrs = list.map((r) => r.address);
      const { data: hits } = await supabase.from("withdrawals").select("id, user_id, amount, asset_symbol, wallet_address, status, created_at").in("wallet_address", addrs).order("created_at", { ascending: false }).limit(50);
      setAffected(hits || []);
    } else setAffected([]);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!address.trim()) return toast.error("Address required");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await (supabase as any).from("address_blacklist").insert({ asset_symbol: asset.trim().toUpperCase(), address: address.trim(), reason: reason.trim() || null, created_by: user?.id });
    if (error) return toast.error(error.message);
    toast.success("Address blocked");
    setAddress(""); setReason(""); load();
  };

  const remove = async (id: string) => {
    if (!confirm("Unblock this address?")) return;
    const { error } = await (supabase as any).from("address_blacklist").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Address unblocked");
    load();
  };

  return (
    <div className="space-y-4">
      <Reveal>
      <Card className="glass-panel border-0">
        <CardHeader><CardTitle className="flex items-center gap-2"><Ban className="w-5 h-5" /> Address Blacklist</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <Input placeholder="Asset (BTC)" value={asset} onChange={(e) => setAsset(e.target.value)} />
            <Input className="md:col-span-2" placeholder="Address to block" value={address} onChange={(e) => setAddress(e.target.value)} />
            <div className="flex gap-2">
              <Input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button onClick={add}><Plus className="w-4 h-4" /></Button>
            </div>
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>Asset</TableHead><TableHead>Address</TableHead><TableHead>Reason</TableHead><TableHead>Blocked</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.asset_symbol}</TableCell>
                  <TableCell className="font-mono text-xs">{r.address}</TableCell>
                  <TableCell>{r.reason || "—"}</TableCell>
                  <TableCell>{new Date(r.created_at).toLocaleDateString()}</TableCell>
                  <TableCell><Button size="sm" variant="outline" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button></TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No blocked addresses.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="glass-panel border-0">
        <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-yellow-500" /> Affected Withdrawals</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>User</TableHead><TableHead>Asset</TableHead><TableHead>Amount</TableHead><TableHead>Address</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {affected.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>{new Date(w.created_at).toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-xs">{w.user_id?.slice(0,8)}…</TableCell>
                  <TableCell>{w.asset_symbol}</TableCell>
                  <TableCell>{Number(w.amount).toFixed(8)}</TableCell>
                  <TableCell className="font-mono text-xs">{w.wallet_address}</TableCell>
                  <TableCell>{w.status}</TableCell>
                </TableRow>
              ))}
              {affected.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No withdrawals touched blocked addresses.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </Reveal>
    </div>
  );
}