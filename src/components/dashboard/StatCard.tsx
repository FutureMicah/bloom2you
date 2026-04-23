import { LucideIcon } from "lucide-react";
import Sparkline from "./Sparkline";

interface Props {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  icon: LucideIcon;
  spark?: number[];
  accent?: "emerald" | "blue" | "amber" | "violet";
}

const accentMap = {
  emerald: { bg: "bg-accent", fg: "text-primary", spark: "hsl(var(--primary))" },
  blue:    { bg: "bg-blue-50", fg: "text-blue-600", spark: "hsl(217 91% 60%)" },
  amber:   { bg: "bg-amber-50", fg: "text-amber-600", spark: "hsl(38 92% 50%)" },
  violet:  { bg: "bg-violet-50", fg: "text-violet-600", spark: "hsl(280 65% 60%)" },
} as const;

export default function StatCard({ label, value, delta, positive = true, icon: Icon, spark, accent = "emerald" }: Props) {
  const a = accentMap[accent];
  return (
    <div className="surface-card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${a.bg} ${a.fg}`}>
          <Icon className="h-5 w-5" />
        </div>
        {delta && (
          <span className={`pill ${positive ? "pill-success" : "pill-danger"} num-tabular`}>{delta}</span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-extrabold font-display num-tabular text-foreground tracking-tight">{value}</p>
        {spark && spark.length > 0 && <Sparkline data={spark} color={a.spark} />}
      </div>
    </div>
  );
}