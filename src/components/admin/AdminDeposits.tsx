import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Check, X, Edit } from "lucide-react";
import { motion } from "framer-motion";

interface Deposit {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  txhash: string | null;
  currency: string;
  created_at: string;
  profiles: {
    full_name: string;
  };
}

const AdminDeposits = () => {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [editing, setEditing] = useState<Deposit | null>(null);
  const [form, setForm] = useState({ amount: "", currency: "USDT", status: "pending", txhash: "" });
  const { toast } = useToast();

  useEffect(() => {
    fetchDeposits();
  }, []);

  const fetchDeposits = async () => {
    try {
      const { data, error } = await supabase
        .from("deposits")
        .select("*, profiles(full_name)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDeposits(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const approveDeposit = async (depositId: string, userId: string, amount: number) => {
    try {
      // Update deposit status
      const { error: depositError } = await supabase
        .from("deposits")
        .update({ status: "approved" })
        .eq("id", depositId);

      if (depositError) throw depositError;

      // Get current balance
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("balance")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      // Update user balance — DB trigger mirrors this to wallet_balances.USDT in real-time
      const newBalance = Number(profile.balance || 0) + Number(amount);
      const { error: balanceError } = await supabase
        .from("profiles")
        .update({ balance: newBalance })
        .eq("id", userId);

      if (balanceError) throw balanceError;

      // Record transaction
      await supabase
        .from("transactions")
        .insert({
          user_id: userId,
          type: "deposit",
          amount: amount,
          description: "Deposit approved",
        });

      // Notify the user
      await supabase.from("notifications").insert({
        user_id: userId,
        title: "Deposit approved",
        message: `Your deposit of $${Number(amount).toFixed(2)} has been credited to your wallet.`,
        type: "success",
      });

      toast({
        title: "Success",
        description: "Deposit approved and balance updated",
      });

      fetchDeposits();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const rejectDeposit = async (depositId: string) => {
    try {
      const { error } = await supabase
        .from("deposits")
        .update({ status: "rejected" })
        .eq("id", depositId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Deposit rejected",
      });

      fetchDeposits();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const openEdit = (d: Deposit) => {
    setEditing(d);
    setForm({
      amount: String(d.amount),
      currency: d.currency || "USDT",
      status: d.status,
      txhash: d.txhash || "",
    });
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      const newAmount = Number(form.amount);
      if (isNaN(newAmount) || newAmount < 0) {
        toast({ title: "Invalid amount", variant: "destructive" });
        return;
      }

      const wasApproved = editing.status === "approved";
      const willBeApproved = form.status === "approved";

      const { error: updErr } = await supabase
        .from("deposits")
        .update({
          amount: newAmount,
          currency: form.currency,
          status: form.status as any,
          txhash: form.txhash || null,
        })
        .eq("id", editing.id);
      if (updErr) throw updErr;

      // Reconcile user balance based on approval state change
      const oldAmount = Number(editing.amount);
      let delta = 0;
      if (!wasApproved && willBeApproved) delta = newAmount;
      else if (wasApproved && !willBeApproved) delta = -oldAmount;
      else if (wasApproved && willBeApproved) delta = newAmount - oldAmount;

      if (delta !== 0) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("balance")
          .eq("id", editing.user_id)
          .single();
        const newBalance = Math.max(0, Number(profile?.balance || 0) + delta);
        await supabase.from("profiles").update({ balance: newBalance }).eq("id", editing.user_id);
      }

      await supabase.from("notifications").insert({
        user_id: editing.user_id,
        title: "Deposit updated",
        message: `Your deposit has been updated by an administrator (status: ${form.status}).`,
        type: "info",
      });

      toast({ title: "Success", description: "Deposit updated" });
      setEditing(null);
      fetchDeposits();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <CardTitle className="text-2xl">Deposit Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>TX Hash</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deposits.map((deposit) => (
                  <TableRow key={deposit.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{deposit.profiles.full_name}</TableCell>
                    <TableCell>${Number(deposit.amount).toFixed(2)}</TableCell>
                    <TableCell>{deposit.currency}</TableCell>
                    <TableCell className="font-mono text-xs max-w-[200px] truncate">
                      {deposit.txhash || "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          deposit.status === "approved"
                            ? "default"
                            : deposit.status === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {deposit.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(deposit.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {deposit.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => approveDeposit(deposit.id, deposit.user_id, deposit.amount)}
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => rejectDeposit(deposit.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openEdit(deposit)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="glass-panel">
          <DialogHeader>
            <DialogTitle>Edit Deposit</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.00000001"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div>
              <Label>Currency</Label>
              <Input
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Transaction Hash (optional)</Label>
              <Input
                value={form.txhash}
                onChange={(e) => setForm({ ...form, txhash: e.target.value })}
              />
            </div>
            <Button onClick={saveEdit} className="w-full">Save Changes</Button>
            <p className="text-xs text-muted-foreground">
              Changing the status will automatically credit or debit the user's balance.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default AdminDeposits;
