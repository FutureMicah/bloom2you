import { NavLink, useLocation } from "react-router-dom";
import { Wallet, LineChart, ArrowLeftRight, History, CandlestickChart } from "lucide-react";
import { motion } from "framer-motion";

const items = [
  { to: "/wallet", icon: Wallet, label: "Wallet" },
  { to: "/markets", icon: LineChart, label: "Markets" },
  { to: "/trade", icon: CandlestickChart, label: "Trade" },
  { to: "/swap", icon: ArrowLeftRight, label: "Swap" },
  { to: "/history", icon: History, label: "History" },
];

export default function FloatingNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Primary"
      className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full bg-foreground/95 backdrop-blur-md px-2 py-2 shadow-[0_18px_50px_-12px_hsl(220_30%_12%/0.45)]"
    >
      {items.map((it) => {
        const active = pathname === it.to || (it.to === "/trade" && pathname.startsWith("/trade"));
        return (
          <NavLink
            key={it.to}
            to={it.to}
            className="relative flex items-center gap-2 rounded-full px-3 py-2 text-background/70 transition-colors"
          >
            {active && (
              <motion.span
                layoutId="floating-pill"
                className="absolute inset-0 rounded-full bg-background"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className={`relative z-10 grid place-items-center ${active ? "text-foreground" : ""}`}>
              <it.icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            {active && (
              <span className="relative z-10 text-xs font-bold text-foreground pr-1">{it.label}</span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}