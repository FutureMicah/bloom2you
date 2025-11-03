import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, TrendingUp, TrendingDown, Wallet, Crown } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const AdminAnalytics = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    premiumUsers: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    pendingDeposits: 0,
    pendingWithdrawals: 0,
    activeInvestments: 0,
    totalInvested: 0,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      // Get total users
      const { count: totalUsers } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      // Get premium users
      const { count: premiumUsers } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("is_premium", true);

      // Get deposits
      const { data: deposits } = await supabase
        .from("deposits")
        .select("amount, status");

      const totalDeposits = deposits?.reduce((sum, d) => sum + Number(d.amount || 0), 0) || 0;
      const pendingDeposits = deposits?.filter(d => d.status === "pending").length || 0;

      // Get withdrawals
      const { data: withdrawals } = await supabase
        .from("withdrawals")
        .select("amount, status");

      const totalWithdrawals = withdrawals?.reduce((sum, w) => sum + Number(w.amount || 0), 0) || 0;
      const pendingWithdrawals = withdrawals?.filter(w => w.status === "pending").length || 0;

      // Get investments
      const { data: investments } = await supabase
        .from("investments")
        .select("amount, status");

      const activeInvestments = investments?.filter(i => i.status === "active").length || 0;
      const totalInvested = investments?.reduce((sum, i) => sum + Number(i.amount || 0), 0) || 0;

      setStats({
        totalUsers: totalUsers || 0,
        premiumUsers: premiumUsers || 0,
        totalDeposits,
        totalWithdrawals,
        pendingDeposits,
        pendingWithdrawals,
        activeInvestments,
        totalInvested,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const statCards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-500",
      bgGradient: "from-blue-500/20 to-blue-600/20",
    },
    {
      title: "Premium Users",
      value: stats.premiumUsers,
      icon: Crown,
      color: "text-yellow-500",
      bgGradient: "from-yellow-500/20 to-yellow-600/20",
    },
    {
      title: "Total Deposits",
      value: `$${stats.totalDeposits.toFixed(2)}`,
      icon: TrendingUp,
      color: "text-green-500",
      bgGradient: "from-green-500/20 to-green-600/20",
      subtitle: `${stats.pendingDeposits} pending`,
    },
    {
      title: "Total Withdrawals",
      value: `$${stats.totalWithdrawals.toFixed(2)}`,
      icon: TrendingDown,
      color: "text-red-500",
      bgGradient: "from-red-500/20 to-red-600/20",
      subtitle: `${stats.pendingWithdrawals} pending`,
    },
    {
      title: "Active Investments",
      value: stats.activeInvestments,
      icon: Wallet,
      color: "text-purple-500",
      bgGradient: "from-purple-500/20 to-purple-600/20",
    },
    {
      title: "Total Invested",
      value: `$${stats.totalInvested.toFixed(2)}`,
      icon: DollarSign,
      color: "text-emerald-500",
      bgGradient: "from-emerald-500/20 to-emerald-600/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className={`glass-panel hover-lift border-0 bg-gradient-to-br ${stat.bgGradient}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
              {stat.subtitle && (
                <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
};

export default AdminAnalytics;
