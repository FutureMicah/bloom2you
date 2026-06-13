import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Check, X } from "lucide-react";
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

      // Update user balance
      const newBalance = Number(profile.balance || 0) + Number(amount);
      const { error: balanceError } = await supabase
        .from("profiles")
        .update({ balance: newBalance })
        .eq("id", userId);

      if (balanceError) throw balanceError;

      // Also credit the per-asset wallet balance so the Wallet page reflects it
      const deposit = deposits.find((d) => d.id === depositId);
      const symbol = deposit?.currency || "USDT";
      const { data: wb } = await supabase
        .from("wallet_balances")
        .select("available")
        .eq("user_id", userId)
        .eq("asset_symbol", symbol)
        .maybeSingle();
      const newAvail = Number(wb?.available || 0) + Number(amount);
      await supabase
        .from("wallet_balances")
        .upsert(
          { user_id: userId, asset_symbol: symbol, available: newAvail, locked: 0 },
          { onConflict: "user_id,asset_symbol" }
        );

      // Record transaction
      await supabase
        .from("transactions")
        .insert({
          user_id: userId,
          type: "deposit",
          amount: amount,
          description: "Deposit approved",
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
                      {deposit.status === "pending" && (
                        <div className="flex gap-2">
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
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminDeposits;
