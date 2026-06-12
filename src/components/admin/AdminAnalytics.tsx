import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, DollarSign, TrendingUp, TrendingDown, Wallet, Crown, Download } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";

const fmtDay = (d: Date) => d.toISOString().slice(0, 10);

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
  const [growth, setGrowth] = useState<{ date: string; users: number; cumulative: number }[]>([]);
  const [flow, setFlow] = useState<{ date: string; deposits: number; withdrawals: number }[]>([]);
  const [rawProfiles, setRawProfiles] = useState<any[]>([]);
  const [rawDeposits, setRawDeposits] = useState<any[]>([]);
  const [rawWithdrawals, setRawWithdrawals] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [{ data: profiles }, { data: deposits }, { data: withdrawals }, { data: investments }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, is_premium, balance, created_at"),
        supabase.from("deposits").select("id, user_id, amount, currency, status, created_at"),
        supabase.from("withdrawals").select("id, user_id, amount, currency, status, created_at"),
        supabase.from("investments").select("amount, status"),
      ]);

      const totalUsers = profiles?.length || 0;
      const premiumUsers = profiles?.filter((p: any) => p.is_premium).length || 0;
      const totalDeposits = deposits?.reduce((s: number, d: any) => s + Number(d.amount || 0), 0) || 0;
      const pendingDeposits = deposits?.filter((d: any) => d.status === "pending").length || 0;
      const totalWithdrawals = withdrawals?.reduce((s: number, w: any) => s + Number(w.amount || 0), 0) || 0;
      const pendingWithdrawals = withdrawals?.filter((w: any) => w.status === "pending").length || 0;
      const activeInvestments = investments?.filter((i: any) => i.status === "active").length || 0;
      const totalInvested = investments?.reduce((s: number, i: any) => s + Number(i.amount || 0), 0) || 0;

      // Build 30-day series
      const days: string[] = [];
      const today = new Date(); today.setHours(0, 0, 0, 0);
      for (let i = 29; i >= 0; i--) {
        const d = new Date(today); d.setDate(d.getDate() - i);
        days.push(fmtDay(d));
      }
      const userCounts: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
      profiles?.forEach((p: any) => {
        if (!p.created_at) return;
        const d = fmtDay(new Date(p.created_at));
        if (d in userCounts) userCounts[d] += 1;
      });
      const pre = profiles?.filter((p: any) => p.created_at && new Date(p.created_at) < new Date(days[0])).length || 0;
      let cum = pre;
      const growthData = days.map((d) => {
        cum += userCounts[d];
        return { date: d.slice(5), users: userCounts[d], cumulative: cum };
      });
      setGrowth(growthData);

      const dep: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
      const wit: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
      deposits?.forEach((x: any) => { const d = fmtDay(new Date(x.created_at)); if (d in dep) dep[d] += Number(x.amount || 0); });
      withdrawals?.forEach((x: any) => { const d = fmtDay(new Date(x.created_at)); if (d in wit) wit[d] += Number(x.amount || 0); });
      setFlow(days.map((d) => ({ date: d.slice(5), deposits: dep[d], withdrawals: wit[d] })));

      setRawProfiles(profiles || []);
      setRawDeposits(deposits || []);
      setRawWithdrawals(withdrawals || []);

      setStats({
        totalUsers, premiumUsers,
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

  const exportCSV = (rows: any[], filename: string) => {
    if (!rows.length) {
      toast({ title: "Nothing to export", description: "No data available." });
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        headers.map((h) => {
          const v = r[h] ?? "";
          const s = String(v).replace(/"/g, '""');
          return /[",\n]/.test(s) ? `"${s}"` : s;
        }).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => exportCSV(rawProfiles, "users.csv")}>
          <Download className="h-3.5 w-3.5 mr-1.5" /> Users CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportCSV(rawDeposits, "deposits.csv")}>
          <Download className="h-3.5 w-3.5 mr-1.5" /> Deposits CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportCSV(rawWithdrawals, "withdrawals.csv")}>
          <Download className="h-3.5 w-3.5 mr-1.5" /> Withdrawals CSV
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className={`glass-panel hover-lift border-0 bg-gradient-to-br ${stat.bgGradient}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-1 px-3 pt-3 sm:px-4 sm:pt-4">
              <CardTitle className="text-[11px] sm:text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
            </CardHeader>
            <CardContent className="px-3 pb-3 sm:px-4 sm:pb-4">
              <div className="text-lg sm:text-2xl lg:text-3xl font-bold truncate">{stat.value}</div>
              {stat.subtitle && (
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="glass-panel">
          <CardHeader><CardTitle className="text-sm">User Growth (30d)</CardTitle></CardHeader>
          <CardContent className="h-[260px] px-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growth}>
                <defs>
                  <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="cumulative" stroke="hsl(var(--primary))" fill="url(#ug)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-panel">
          <CardHeader><CardTitle className="text-sm">Deposits vs Withdrawals (30d)</CardTitle></CardHeader>
          <CardContent className="h-[260px] px-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={flow}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="deposits" fill="hsl(var(--success))" radius={[4,4,0,0]} />
                <Bar dataKey="withdrawals" fill="hsl(var(--danger))" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminAnalytics;
