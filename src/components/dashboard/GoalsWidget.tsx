import { Target, Plus } from "lucide-react";
import { fmtUSD } from "@/lib/format";
import { Link } from "react-router-dom";

interface Goal { id: string; title: string; current_amount: number; target_amount: number; category?: string | null; }

export default function GoalsWidget({ goals }: { goals: Goal[] }) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Goals</p>
          <h3 className="font-bold text-base">Your milestones</h3>
        </div>
        <Link to="/goals" className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-primary hover:bg-accent/80">
          <Plus className="h-4 w-4" />
        </Link>
      </div>
      {goals.length === 0 && (
        <Link to="/goals" className="block rounded-xl border-2 border-dashed border-border p-6 text-center hover:border-primary/50 transition-colors">
          <Target className="mx-auto h-6 w-6 text-muted-foreground mb-2" />
          <p className="text-sm font-semibold">Set your first goal</p>
          <p className="text-xs text-muted-foreground">House, vacation, retirement…</p>
        </Link>
      )}
      <ul className="space-y-4">
        {goals.map((g) => {
          const pct = Math.min(100, (Number(g.current_amount) / Math.max(1, Number(g.target_amount))) * 100);
          return (
            <li key={g.id}>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <p className="font-semibold truncate">{g.title}</p>
                <span className="num-tabular text-muted-foreground text-xs">
                  {fmtUSD(g.current_amount)} / {fmtUSD(g.target_amount)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-gradient-hero rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}