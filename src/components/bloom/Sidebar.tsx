import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  TrendingUp,
  ArrowDownToLine,
  ArrowUpFromLine,
  LineChart,
  Sparkles,
  Target,
  BookOpen,
  Trophy,
  Crown,
  Settings,
  Bell,
} from "lucide-react";
import Logo from "./Logo";
import { motion } from "framer-motion";

const sections = [
  {
    label: "Main",
    items: [
      { to: "/dashboard", icon: LayoutDashboard, label: "Overview" },
      { to: "/markets", icon: LineChart, label: "Markets" },
      { to: "/investments", icon: TrendingUp, label: "Invest" },
      { to: "/insights", icon: Sparkles, label: "AI Insights" },
    ],
  },
  {
    label: "Money",
    items: [
      { to: "/deposits", icon: ArrowDownToLine, label: "Deposit" },
      { to: "/withdrawals", icon: ArrowUpFromLine, label: "Withdraw" },
      { to: "/goals", icon: Target, label: "Goals" },
    ],
  },
  {
    label: "Grow",
    items: [
      { to: "/learn", icon: BookOpen, label: "Learn" },
      { to: "/leaderboard", icon: Trophy, label: "Leaderboard" },
      { to: "/premium", icon: Crown, label: "Premium" },
    ],
  },
];

export default function Sidebar({ isAdmin }: { isAdmin?: boolean }) {
  const location = useLocation();
  return (
    <aside className="hidden lg:flex w-[260px] shrink-0 flex-col gap-6 border-r border-border bg-card/60 backdrop-blur-md p-5 sticky top-0 h-screen">
      <Logo />
      <nav className="flex-1 overflow-y-auto pr-1 -mr-1">
        {sections.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="px-3 mb-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">{section.label}</p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all
                        ${active
                          ? "bg-gradient-hero text-primary-foreground shadow-glow"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
                    >
                      <item.icon className="h-4.5 w-4.5" strokeWidth={2.2} />
                      <span>{item.label}</span>
                      {active && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 -z-10 rounded-xl"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {isAdmin && (
          <div>
            <p className="px-3 mb-2 text-[10px] uppercase tracking-widest text-muted-foreground/80">Admin</p>
            <NavLink to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all">
              <Settings className="h-4 w-4" />
              Admin Panel
            </NavLink>
          </div>
        )}
      </nav>
      <div className="rounded-2xl bg-gradient-hero p-4 text-primary-foreground shadow-glow">
        <div className="flex items-center gap-2 mb-1.5">
          <Crown className="h-4 w-4 text-premium" />
          <p className="text-xs font-bold uppercase tracking-wider">Go Premium</p>
        </div>
        <p className="text-xs opacity-90 mb-3 leading-relaxed">Unlock pro charts, multi-wallets and priority support.</p>
        <a href="/premium" className="inline-flex items-center text-xs font-bold bg-white/15 hover:bg-white/25 transition-colors rounded-lg px-3 py-1.5">
          Upgrade →
        </a>
      </div>
    </aside>
  );
}