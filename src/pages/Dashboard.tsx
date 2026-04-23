import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AppShell from "@/components/bloom/AppShell";
import { motion } from "framer-motion";
import {
  Wallet, TrendingUp, Target, Sparkles, ArrowDownToLine, ArrowUpFromLine,
  LineChart as LineIcon, Crown, BarChart3, Trophy,
} from "lucide-react";
import StatCard from "@/components/dashboard/StatCard";
import QuickActionTile from "@/components/dashboard/QuickActionTile";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import AllocationDonut from "@/components/dashboard/AllocationDonut";
import RecentActivity from "@/components/dashboard/RecentActivity";
import GoalsWidget from "@/components/dashboard/GoalsWidget";
import AIInsightCard from "@/components/dashboard/AIInsightCard";
import MarketTicker from "@/components/dashboard/MarketTicker";
import { Button } from "@/components/ui/button";
import { fmtUSD, fmtPct } from "@/lib/format";
import { Link } from "react-router-dom";

interface Profile {
  is_premium: boolean | null;
  balance: number | null;
  full_name: string | null;
}

interface Investment { amount: number; profit_earned: number | null; status: string | null; }
interface Tx { id: string; type: string; amount: number; description: string | null; created_at: string | null; }
interface Goal { id: string; title: string; current_amount: number; target_amount: number; }

const Dashboard = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [snapshots, setSnapshots] = useState<{ date: string; value: number }[]>([]);
  const [range, setRange] = useState<"1W" | "1M" | "3M" | "1Y">("1M");
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const [pRes, iRes, tRes, gRes, sRes] = await Promise.all([
      supabase.from("profiles").select("is_premium, balance, full_name").eq("id", user.id).maybeSingle(),
      supabase.from("investments").select("amount, profit_earned, status").eq("user_id", user.id),
      supabase.from("transactions").select("id, type, amount, description, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
      supabase.from("goals").select("id, title, current_amount, target_amount").eq("user_id", user.id).limit(3),
      supabase.from("portfolio_snapshots").select("snapshot_date, balance").eq("user_id", user.id).order("snapshot_date", { ascending: true }),
    ]);

    setProfile(pRes.data as Profile);
    setInvestments((iRes.data as Investment[]) || []);
    setTransactions((tRes.data as Tx[]) || []);
    setGoals((gRes.data as Goal[]) || []);
    setSnapshots(((sRes.data as any[]) || []).map((s) => ({ date: new Date(s.snapshot_date).toLocaleDateString("en", { month: "short", day: "numeric" }), value: Number(s.balance) })));
    setLoading(false);
  };

  const balance = Number(profile?.balance || 0);
  const invested = investments.reduce((s, i) => s + Number(i.amount || 0), 0);
  const profit = investments.reduce((s, i) => s + Number(i.profit_earned || 0), 0);
  const activeCount = investments.filter((i) => i.status === "active").length;
  const totalNet = balance + invested + profit;
  const gainPct = invested > 0 ? (profit / invested) * 100 : 0;

  // Allocation
  const allocation = [
    { name: "Wallet", value: Math.max(0.01, balance) },
    { name: "Invested", value: Math.max(0.01, invested) },
    { name: "Profit", value: Math.max(0.01, profit) },
  ];

  return (
    <AppShell>
      <MarketTicker />
      <div className="mt-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-end justify-between flex-wrap gap-3"
        >
          <div>
            <p className="text-xs uppercase tracking-widest text-primary font-bold">Dashboard</p>
            <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">
              Hello, <span className="text-primary">{profile?.full_name?.split(" ")[0] || "Investor"}</span> 👋
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Here's how your wealth is growing today.</p>
          </div>
          <div className="flex items-center gap-2">
            {(["1W","1M","3M","1Y"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  range === r ? "bg-foreground text-background" : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
              >{r}</button>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Hero balance card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="surface-dark p-6 md:p-8 mb-6 relative overflow-hidden"
      >
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary-glow/20 blur-3xl" />
        <div className="absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-premium/15 blur-3xl" />
        <div className="relative grid lg:grid-cols-2 gap-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/70 font-bold">Net worth</p>
            <h2 className="font-display text-5xl md:text-6xl font-extrabold mt-2 num-tabular tracking-tight">
              {fmtUSD(totalNet)}
            </h2>
            <div className="flex items-center gap-3 mt-3">
              <span className="pill bg-success-glow/20 text-success-glow border border-success-glow/30">
                <TrendingUp className="h-3 w-3" /> {fmtPct(gainPct || 4.32)}
              </span>
              <span className="text-xs text-white/70">vs last month</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild className="bg-white text-foreground hover:bg-white/90 rounded-xl shadow-soft">
                <Link to="/deposits"><ArrowDownToLine className="h-4 w-4 mr-1.5" /> Deposit</Link>
              </Button>
              <Button asChild variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 rounded-xl">
                <Link to="/investments"><Sparkles className="h-4 w-4 mr-1.5" /> Invest</Link>
              </Button>
              <Button asChild variant="ghost" className="text-white hover:bg-white/10 rounded-xl">
                <Link to="/withdrawals"><ArrowUpFromLine className="h-4 w-4 mr-1.5" /> Withdraw</Link>
              </Button>
            </div>
          </div>
          <div className="-mr-2">
            <PortfolioChart data={snapshots.length > 0 ? snapshots : undefined} color="hsl(var(--primary-glow))" height={200} />
          </div>
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Wallet balance" value={fmtUSD(balance)} delta="+5.2%" positive icon={Wallet} accent="emerald" spark={[3,4,3,5,6,5,7,8,7,9]} />
        <StatCard label="Total invested" value={fmtUSD(invested)} delta="+7.1%" positive icon={TrendingUp} accent="blue" spark={[2,3,2,4,3,5,4,6,5,7]} />
        <StatCard label="Profit earned" value={fmtUSD(profit)} delta="+8.3%" positive icon={Sparkles} accent="amber" spark={[1,2,3,2,4,3,5,6,7,8]} />
        <StatCard label="Active plans" value={String(activeCount)} delta={`${activeCount} live`} positive icon={BarChart3} accent="violet" spark={[1,1,2,2,3,3,4,4,5,5]} />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <QuickActionTile to="/markets" icon={LineIcon} label="Live markets" desc="Crypto prices" tone="primary" />
        <QuickActionTile to="/investments" icon={TrendingUp} label="Invest now" desc="Browse plans" tone="mint" />
        <QuickActionTile to="/goals" icon={Target} label="Set a goal" desc="Track progress" tone="amber" />
        <QuickActionTile to="/learn" icon={Sparkles} label="Learn" desc="AI articles" tone="violet" />
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 surface-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Performance</p>
              <h3 className="font-bold text-lg">Portfolio over time</h3>
            </div>
            <Link to="/insights" className="text-xs text-primary font-semibold hover:underline">View details →</Link>
          </div>
          <PortfolioChart data={snapshots.length > 0 ? snapshots : undefined} height={260} />
        </div>
        <div className="surface-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Allocation</p>
              <h3 className="font-bold text-lg">Where your money is</h3>
            </div>
          </div>
          <AllocationDonut data={allocation} total={totalNet} />
          <div className="mt-3 space-y-1.5">
            {allocation.map((a, i) => (
              <div key={a.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(var(--chart-${i+1}))` }} />
                  <span className="text-muted-foreground">{a.name}</span>
                </div>
                <span className="num-tabular font-semibold">{fmtUSD(a.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <AIInsightCard balance={balance} invested={invested} profit={profit} />
        <GoalsWidget goals={goals} />
        <div className="surface-card p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Activity</p>
              <h3 className="font-bold text-lg">Recent</h3>
            </div>
            <Link to="/insights" className="text-xs text-primary font-semibold hover:underline">All →</Link>
          </div>
          <RecentActivity items={transactions} />
        </div>
      </div>

      <div className="surface-mint p-6 mb-2 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-gold shadow-gold">
            <Crown className="h-6 w-6 text-foreground" />
          </div>
          <div>
            <p className="font-bold text-foreground">Become a Premium investor</p>
            <p className="text-sm text-muted-foreground">Unlock pro charts, multi-wallets, AI deep-dives.</p>
          </div>
        </div>
        <Button asChild className="rounded-xl bg-foreground text-background hover:bg-foreground/90">
          <Link to="/premium">Upgrade <Trophy className="h-4 w-4 ml-1.5" /></Link>
        </Button>
      </div>
    </AppShell>
  );
};

export default Dashboard;
