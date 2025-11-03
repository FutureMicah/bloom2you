import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface Investment {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  profit_earned: number;
  start_date: string;
  end_date: string;
  profiles: {
    full_name: string;
  };
  investment_plans: {
    name: string;
    roi_percent: number;
  };
}

const AdminInvestments = () => {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchInvestments();
  }, []);

  const fetchInvestments = async () => {
    try {
      const { data, error } = await supabase
        .from("investments")
        .select("*, profiles(full_name), investment_plans(name, roi_percent)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setInvestments(data || []);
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
          <CardTitle className="text-2xl">Active Investments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>ROI %</TableHead>
                  <TableHead>Profit Earned</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {investments.map((investment) => (
                  <TableRow key={investment.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{investment.profiles.full_name}</TableCell>
                    <TableCell>{investment.investment_plans.name}</TableCell>
                    <TableCell>${Number(investment.amount).toFixed(2)}</TableCell>
                    <TableCell>{Number(investment.investment_plans.roi_percent).toFixed(2)}%</TableCell>
                    <TableCell className="text-green-500">
                      ${Number(investment.profit_earned || 0).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          investment.status === "active"
                            ? "default"
                            : investment.status === "completed"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {investment.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(investment.start_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {investment.end_date ? new Date(investment.end_date).toLocaleDateString() : "N/A"}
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

export default AdminInvestments;
