import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import AIInsightCard from "@/components/dashboard/AIInsightCard";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import { supabase } from "@/integrations/supabase/client";
import { fmtUSD } from "@/lib/format";

const Insights = () => {
  const [data, setData] = useState({ balance: 0, invested: 0, profit: 0 });
  useEffect(() => { (async () => {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const [{ data: p }, { data: i }] = await Promise.all([
      supabase.from("profiles").select("balance").eq("id", user.id).maybeSingle(),
      supabase.from("investments").select("amount, profit_earned").eq("user_id", user.id),
    ]);
    setData({
      balance: Number((p as any)?.balance || 0),
      invested: ((i as any[]) || []).reduce((s, x) => s + Number(x.amount), 0),
      profit: ((i as any[]) || []).reduce((s, x) => s + Number(x.profit_earned || 0), 0),
    });
  })(); }, []);
  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">AI Insights</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">Your money, decoded.</h1>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <AIInsightCard {...data} />
        <div className="surface-card p-6">
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Net worth trajectory</p>
          <PortfolioChart height={280} />
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div><p className="text-xs text-muted-foreground">Wallet</p><p className="font-bold num-tabular">{fmtUSD(data.balance)}</p></div>
            <div><p className="text-xs text-muted-foreground">Invested</p><p className="font-bold num-tabular">{fmtUSD(data.invested)}</p></div>
            <div><p className="text-xs text-muted-foreground">Profit</p><p className="font-bold num-tabular text-success">{fmtUSD(data.profit)}</p></div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
export default Insights;
