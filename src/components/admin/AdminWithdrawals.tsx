import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Check, X } from "lucide-react";
import { motion } from "framer-motion";
import { logWithdrawalApproval, logBalanceChange } from "@/lib/auditLogger";

interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  wallet_address: string;
  currency: string;
  created_at: string;
  profiles: {
    full_name: string;
    balance: number;
  };
}

const AdminWithdrawals = () => {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const fetchWithdrawals = async () => {
    try {
      const { data, error } = await supabase
        .from("withdrawals")
        .select("*, profiles(full_name, balance)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setWithdrawals(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const approveWithdrawal = async (withdrawalId: string, userId: string, amount: number) => {
    try {
      // Update withdrawal status
      const { error: withdrawalError } = await supabase
        .from("withdrawals")
        .update({ status: "approved" })
        .eq("id", withdrawalId);

      if (withdrawalError) throw withdrawalError;

      // Record transaction
      await supabase
        .from("transactions")
        .insert({
          user_id: userId,
          type: "withdrawal",
          amount: -amount,
          description: "Withdrawal approved",
        });

      // Log withdrawal approval
      await logWithdrawalApproval(withdrawalId, userId, amount, "approved");

      toast({
        title: "Success",
        description: "Withdrawal approved",
      });

      fetchWithdrawals();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const rejectWithdrawal = async (withdrawalId: string, userId: string, amount: number) => {
    try {
      // Update withdrawal status
      const { error: withdrawalError } = await supabase
        .from("withdrawals")
        .update({ status: "rejected" })
        .eq("id", withdrawalId);

      if (withdrawalError) throw withdrawalError;

      // Refund balance
      const withdrawal = withdrawals.find(w => w.id === withdrawalId);
      if (withdrawal) {
        const oldBalance = Number(withdrawal.profiles.balance);
        const newBalance = oldBalance + Number(amount);
        
        await supabase
          .from("profiles")
          .update({ balance: newBalance })
          .eq("id", userId);

        // Log balance refund
        await logBalanceChange(
          userId,
          oldBalance,
          newBalance,
          `Refund for rejected withdrawal ${withdrawalId}`
        );
      }

      // Log withdrawal rejection
      await logWithdrawalApproval(withdrawalId, userId, amount, "rejected");

      toast({
        title: "Success",
        description: "Withdrawal rejected and balance refunded",
      });

      fetchWithdrawals();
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
          <CardTitle className="text-2xl">Withdrawal Management</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Wallet Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.map((withdrawal) => (
                  <TableRow key={withdrawal.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{withdrawal.profiles.full_name}</TableCell>
                    <TableCell>${Number(withdrawal.amount).toFixed(2)}</TableCell>
                    <TableCell>{withdrawal.currency}</TableCell>
                    <TableCell className="font-mono text-xs max-w-[200px] truncate">
                      {withdrawal.wallet_address}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          withdrawal.status === "approved"
                            ? "default"
                            : withdrawal.status === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {withdrawal.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(withdrawal.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {withdrawal.status === "pending" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => approveWithdrawal(withdrawal.id, withdrawal.user_id, withdrawal.amount)}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => rejectWithdrawal(withdrawal.id, withdrawal.user_id, withdrawal.amount)}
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

export default AdminWithdrawals;
