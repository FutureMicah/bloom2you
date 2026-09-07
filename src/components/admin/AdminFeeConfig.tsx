import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Reveal } from "@/components/bloom/Reveal";

interface Fee {
  id: string;
  scope: string;
  swap_fee_pct: number;
  withdrawal_fee: number;
  min_withdrawal: number;
  max_withdrawal: number;
  updated_at: string;
}

export default function AdminFeeConfig() {
  const [rows, setRows] = useState<Fee[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [newScope, setNewScope] = useState("");

  const load = async () => {
    const { data } = await (supabase as any).from("fee_config").select("*").order("scope");
    setRows((data as any) || []);
  };
  useEffect(() => { load(); }, []);

  const save = async (r: Fee) => {
    setBusy(r.id);
    const { error } = await (supabase as any).from("fee_config").update({
      swap_fee_pct: Number(r.swap_fee_pct) || 0,
      withdrawal_fee: Number(r.withdrawal_fee) || 0,
      min_withdrawal: Number(r.min_withdrawal) || 0,
      max_withdrawal: Number(r.max_withdrawal) || 0,
    }).eq("id", r.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(`Fees for ${r.scope} saved — applies to new transactions only.`);
    load();
  };

  const addScope = async () => {
    const s = newScope.trim();
    if (!s) return;
    const { error } = await (supabase as any).from("fee_config").insert({ scope: s, swap_fee_pct: 0, withdrawal_fee: 0, min_withdrawal: 0, max_withdrawal: 0 });
    if (error) return toast.error(error.message);
    setNewScope("");
    load();
  };

  const del = async (id: string) => {
    if (!confirm("Delete this fee rule?")) return;
    await (supabase as any).from("fee_config").delete().eq("id", id);
    load();
  };

  return (
    <Reveal>
    <Card className="glass-panel border-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>Fee Configuration</CardTitle>
        <div className="flex items-center gap-2">
          <Input placeholder='scope (e.g. "global" or "BTC")' value={newScope} onChange={(e) => setNewScope(e.target.value)} className="w-56" />
          <Button size="sm" onClick={addScope}><Plus className="w-3 h-3 mr-1" />Add</Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">Fee changes apply to <strong>new</strong> transactions only. Historic records keep the fee they were charged.</p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Scope</TableHead>
              <TableHead>Swap fee %</TableHead>
              <TableHead>Withdraw fee</TableHead>
              <TableHead>Min withdraw</TableHead>
              <TableHead>Max withdraw</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-sm">{r.scope}</TableCell>
                  {(["swap_fee_pct","withdrawal_fee","min_withdrawal","max_withdrawal"] as const).map((k) => (
                    <TableCell key={k}>
                      <Input type="number" step="0.0001" value={r[k] as any ?? 0}
                        onChange={(e) => setRows((prev) => prev.map((x) => x.id === r.id ? { ...x, [k]: e.target.value as any } : x))}
                        className="w-28" />
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busy === r.id} onClick={() => save(r)}>
                        {busy === r.id && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => del(r.id)}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No fee rules yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
    </Reveal>
  );
}