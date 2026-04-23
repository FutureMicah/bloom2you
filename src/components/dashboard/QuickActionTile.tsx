import { Link } from "react-router-dom";
import { LucideIcon } from "lucide-react";

interface Props {
  to: string;
  icon: LucideIcon;
  label: string;
  desc?: string;
  tone?: "primary" | "mint" | "amber" | "violet";
}

const toneMap: Record<NonNullable<Props["tone"]>, string> = {
  primary: "bg-gradient-hero text-primary-foreground shadow-glow",
  mint: "bg-accent text-accent-foreground",
  amber: "bg-gradient-gold text-foreground shadow-soft",
  violet: "bg-gradient-violet text-white shadow-soft",
};

export default function QuickActionTile({ to, icon: Icon, label, desc, tone = "mint" }: Props) {
  return (
    <Link to={to} className="group block surface-card p-5 hover-lift">
      <div className={`mb-3 grid h-11 w-11 place-items-center rounded-2xl ${toneMap[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-foreground">{label}</p>
      {desc && <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>}
    </Link>
  );
}