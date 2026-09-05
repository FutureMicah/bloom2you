import { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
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
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="surface-card card-interactive specular tilt-3d group p-5"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: "transform, opacity" }}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className={`grid h-10 w-10 place-items-center rounded-xl ${a.bg} ${a.fg} transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3`}
        >
          <Icon className="h-5 w-5" />
        </div>
        {delta && (
          <motion.span
            initial={reduce ? false : { opacity: 0, scale: 0.9 }}
            whileInView={reduce ? undefined : { opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className={`pill ${positive ? "pill-success" : "pill-danger"} num-tabular`}
          >
            {delta}
          </motion.span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-extrabold font-display num-tabular text-foreground tracking-tight">{value}</p>
        {spark && spark.length > 0 && <Sparkline data={spark} color={a.spark} />}
      </div>
    </motion.div>
  );
}