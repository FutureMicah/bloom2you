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
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)" }}
      className="lg:hidden fixed left-1/2 -translate-x-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 overflow-hidden rounded-full bg-foreground/95 backdrop-blur-md px-1.5 py-1.5 shadow-[0_18px_50px_-12px_hsl(220_30%_12%/0.45)] ring-1 ring-background/10"
    >
      {items.map((it) => {
        const active =
          pathname === it.to ||
          (it.to === "/trade" && pathname.startsWith("/trade")) ||
          (it.to === "/wallet" && (pathname === "/" || pathname === "/dashboard"));
        return (
          <NavLink
            key={it.to}
            to={it.to}
            aria-label={it.label}
            aria-current={active ? "page" : undefined}
            className="group relative flex items-center gap-1.5 rounded-full px-2.5 py-2 text-background/70 hover:text-background transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-background/40"
          >
            {active && (
              <motion.span
                layoutId="floating-pill"
                className="absolute inset-0 rounded-full bg-background"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span
              className={`relative z-10 grid place-items-center transition-transform duration-200 group-hover:scale-110 group-active:scale-95 ${
                active ? "text-foreground" : ""
              }`}
            >
              <it.icon className="h-[17px] w-[17px]" strokeWidth={2.2} />
            </span>
            <motion.span
              initial={false}
              animate={{
                width: active ? "auto" : 0,
                opacity: active ? 1 : 0,
                marginRight: active ? 4 : 0,
              }}
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
              className="relative z-10 overflow-hidden whitespace-nowrap text-[11px] font-bold text-foreground"
            >
              {it.label}
            </motion.span>
          </NavLink>
        );
      })}
    </nav>
  );
}