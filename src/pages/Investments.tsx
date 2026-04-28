import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AppShell from "@/components/bloom/AppShell";
import { Button } from "@/components/ui/button";
import { TrendingUp, Sparkles, CheckCircle2 } from "lucide-react";
import { fmtUSD } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import RealEstate from "@/components/investments/RealEstate";

interface Plan { id: string; name: string; min_amount: number; max_amount: number; roi_percent: number; duration_days: number; status: boolean | null; }

const Investments = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const { toast } = useToast();
  useEffect(() => {
    supabase.from("investment_plans").select("*").eq("status", true).then(({ data }) => setPlans((data as Plan[]) || []));
  }, []);

  const invest = async (plan: Plan) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("investments").insert({ user_id: user.id, plan_id: plan.id, amount: plan.min_amount, status: "active" });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Investment created", description: `${plan.name} started for ${fmtUSD(plan.min_amount)}` });
  };

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">Invest</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">Pick a growth plan</h1>
        <p className="text-sm text-muted-foreground mt-1">Earn predictable returns. Start with as little as $100.</p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {plans.map((p, i) => (
          <div key={p.id} className={`surface-card p-6 hover-lift ${i === 1 ? "border-2 border-foreground" : ""}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-hero text-primary-foreground"><TrendingUp className="h-5 w-5" /></div>
              <h3 className="font-bold text-lg">{p.name}</h3>
            </div>
            <p className="font-display text-4xl font-extrabold num-tabular text-primary">{p.roi_percent}%</p>
            <p className="text-xs text-muted-foreground">ROI · {p.duration_days} days</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Min {fmtUSD(p.min_amount)}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Max {fmtUSD(p.max_amount)}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Daily compound</li>
            </ul>
            <Button onClick={() => invest(p)} className="w-full mt-5 rounded-xl bg-foreground text-background hover:bg-foreground/90">Invest now</Button>
          </div>
        ))}
        {plans.length === 0 && <p className="text-muted-foreground col-span-full text-center py-10">No plans yet. Check back soon.</p>}
      </div>

      <RealEstate />
    </AppShell>
  );
};
export default Investments;
