import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Target } from "lucide-react";
import { fmtUSD } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

interface Goal { id: string; title: string; current_amount: number; target_amount: number; category: string | null; target_date: string | null; }

const Goals = () => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(""); const [target, setTarget] = useState("");
  const { toast } = useToast();
  const load = async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const { data } = await supabase.from("goals").select("*").eq("user_id", user.id); setGoals((data as Goal[]) || []); };
  useEffect(() => { load(); }, []);

  const create = async () => {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { error } = await supabase.from("goals").insert({ user_id: user.id, title, target_amount: parseFloat(target) || 0 });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else { setOpen(false); setTitle(""); setTarget(""); load(); toast({ title: "Goal created" }); }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary font-bold">Goals</p>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">What are you saving for?</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="rounded-xl bg-foreground text-background hover:bg-foreground/90"><Plus className="h-4 w-4 mr-1.5" /> New goal</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create a new goal</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Dream house deposit" /></div>
              <div><Label>Target amount (USD)</Label><Input type="number" value={target} onChange={e => setTarget(e.target.value)} placeholder="50000" /></div>
              <Button onClick={create} className="w-full rounded-xl">Create goal</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {goals.length === 0 && <div className="surface-card p-12 text-center col-span-full"><Target className="mx-auto h-10 w-10 text-muted-foreground mb-3" /><p className="font-semibold">No goals yet</p><p className="text-sm text-muted-foreground">Create your first one to start tracking progress.</p></div>}
        {goals.map(g => {
          const pct = Math.min(100, (Number(g.current_amount) / Math.max(1, Number(g.target_amount))) * 100);
          return (
            <div key={g.id} className="surface-card p-6">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-primary mb-4"><Target className="h-5 w-5" /></div>
              <h3 className="font-bold text-lg">{g.title}</h3>
              <p className="text-xs text-muted-foreground mb-4">{g.category || "Savings"}</p>
              <div className="h-2.5 bg-muted rounded-full overflow-hidden mb-2"><div className="h-full bg-gradient-hero rounded-full" style={{ width: `${pct}%` }} /></div>
              <div className="flex justify-between text-sm num-tabular"><span className="font-bold">{fmtUSD(g.current_amount)}</span><span className="text-muted-foreground">of {fmtUSD(g.target_amount)}</span></div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
};
export default Goals;
