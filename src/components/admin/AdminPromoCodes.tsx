import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Gift } from "lucide-react";
import { motion } from "framer-motion";

interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  bonus_amount: number;
  min_investment: number;
  is_active: boolean;
}

interface Claim {
  id: string;
  user_id: string;
  promo_code: string;
  bonus_amount: number;
  min_investment: number;
  status: string;
  credited_at: string | null;
  created_at: string;
}

const empty = { code: "", description: "", bonus_amount: "", min_investment: "", is_active: true };

const AdminPromoCodes = () => {
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    const [{ data: c }, { data: cl }] = await Promise.all([
      supabase.from("promo_codes").select("*").order("created_at", { ascending: false }),
      supabase.from("user_promos").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    setCodes((c as any) || []);
    setClaims((cl as any) || []);
    const ids = [...new Set(((cl as any) || []).map((x: Claim) => x.user_id))];
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("id, full_name, bloom_id").in("id", ids as string[]);
      const map: Record<string, string> = {};
      (profs || []).forEach((p: any) => { map[p.id] = p.full_name || p.bloom_id || p.id.slice(0, 8); });
      setNames(map);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.code.trim()) {
      toast({ title: "Code required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description || null,
        bonus_amount: Number(form.bonus_amount || 0),
        min_investment: Number(form.min_investment || 0),
        is_active: form.is_active,
      };
      const { error } = editing
        ? await supabase.from("promo_codes").update(payload).eq("id", editing.id)
        : await supabase.from("promo_codes").insert(payload);
      if (error) throw error;
      toast({ title: `Promo code ${editing ? "updated" : "created"}` });
      setOpen(false);
      setEditing(null);
      setForm(empty);
      load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("promo_codes").delete().eq("id", id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    toast({ title: "Promo code deleted" });
    load();
  };

  const toggle = async (p: PromoCode) => {
    const { error } = await supabase.from("promo_codes").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
    load();
  };

  const creditNow = async (claim: Claim) => {
    try {
      const { data: profile, error: pe } = await supabase.from("profiles").select("balance").eq("id", claim.user_id).maybeSingle();
      if (pe) throw pe;
      const { error: be } = await supabase
        .from("profiles")
        .update({ balance: Number(profile?.balance || 0) + Number(claim.bonus_amount) })
        .eq("id", claim.user_id);
      if (be) throw be;
      const { error: ue } = await supabase
        .from("user_promos")
        .update({ status: "credited", credited_at: new Date().toISOString() })
        .eq("id", claim.id);
      if (ue) throw ue;
      await supabase.from("notifications").insert({
        user_id: claim.user_id,
        title: "Bonus credited 🎉",
        message: `Your $${claim.bonus_amount} ${claim.promo_code} bonus has been added to your balance.`,
        type: "success",
      });
      toast({ title: "Bonus credited" });
      load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const openEdit = (p: PromoCode) => {
    setEditing(p);
    setForm({
      code: p.code,
      description: p.description || "",
      bonus_amount: String(p.bonus_amount),
      min_investment: String(p.min_investment),
      is_active: p.is_active,
    });
    setOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="space-y-4">
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-xl sm:text-2xl flex items-center gap-2"><Gift className="h-5 w-5" /> Promo Codes</CardTitle>
            <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setEditing(null); setForm(empty); } }}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-2" /> New code</Button>
              </DialogTrigger>
              <DialogContent className="glass-panel">
                <DialogHeader><DialogTitle>{editing ? "Edit" : "Create"} promo code</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Code</Label>
                    <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="GET500" />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Get $500 after investing $500" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Bonus (USD)</Label>
                      <Input type="number" value={form.bonus_amount} onChange={(e) => setForm({ ...form, bonus_amount: e.target.value })} />
                    </div>
                    <div>
                      <Label>Min investment (USD)</Label>
                      <Input type="number" value={form.min_investment} onChange={(e) => setForm({ ...form, min_investment: e.target.value })} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Active</Label>
                    <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
                  </div>
                  <Button className="w-full" onClick={save} disabled={saving}>{saving ? "Saving…" : editing ? "Update" : "Create"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Bonus</TableHead>
                <TableHead>Min invest</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {codes.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono font-bold">{p.code}</TableCell>
                  <TableCell>${Number(p.bonus_amount).toLocaleString()}</TableCell>
                  <TableCell>${Number(p.min_investment).toLocaleString()}</TableCell>
                  <TableCell><Switch checked={p.is_active} onCheckedChange={() => toggle(p)} /></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(p)}><Edit className="w-3 h-3" /></Button>
                      <Button size="sm" variant="destructive" onClick={() => remove(p.id)}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!codes.length && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No promo codes yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="glass-panel border-0">
        <CardHeader><CardTitle className="text-lg">Promo claims</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Bonus</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {claims.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{names[c.user_id] || c.user_id.slice(0, 8)}</TableCell>
                  <TableCell className="font-mono">{c.promo_code}</TableCell>
                  <TableCell>${Number(c.bonus_amount).toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant={c.status === "credited" ? "default" : "secondary"}>{c.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {c.status === "pending" && (
                      <Button size="sm" onClick={() => creditNow(c)}>Credit now</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {!claims.length && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No claims yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminPromoCodes;
