import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  Wallet,
  LineChart,
  CandlestickChart,
  ArrowLeftRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  Bell,
  Settings,
  ClipboardList,
  Sprout,
  Gift,
  User,
  Shield,
  LifeBuoy,
} from "lucide-react";
import Logo from "./Logo";

const sections = [
  {
    label: "Overview",
    items: [
      { to: "/wallet", icon: Wallet, label: "Wallet" },
      { to: "/markets", icon: LineChart, label: "Markets" },
    ],
  },
  {
    label: "Trade",
    items: [
      { to: "/trade", icon: CandlestickChart, label: "Spot Exchange" },
      { to: "/swap", icon: ArrowLeftRight, label: "Convert / Swap" },
      { to: "/orders", icon: ClipboardList, label: "Orders" },
      { to: "/earn", icon: Sprout, label: "Earn" },
    ],
  },
  {
    label: "Money",
    items: [
      { to: "/receive", icon: ArrowDownToLine, label: "Deposit" },
      { to: "/send", icon: ArrowUpFromLine, label: "Withdraw" },
      { to: "/history", icon: History, label: "History" },
      { to: "/alerts", icon: Bell, label: "Price Alerts" },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/profile", icon: User, label: "Profile" },
      { to: "/security", icon: Shield, label: "Security" },
      { to: "/referrals", icon: Gift, label: "Referrals" },
    ],
  },
];

interface Props {
  isAdmin?: boolean;
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}

export default function SidebarContent({ isAdmin, variant = "desktop", onNavigate }: Props) {
  const { pathname } = useLocation();

  return (
    <div className="flex h-full flex-col gap-5 p-5 bg-card">
      <Logo />
      <nav className="flex-1 overflow-y-auto pr-1 -mr-1">
        {sections.map((section) => (
          <div key={section.label} className="mb-4">
            <p className="px-3 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground/80 font-bold">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active =
                  pathname === item.to ||
                  (item.to === "/trade" && pathname.startsWith("/trade")) ||
                  (item.to === "/wallet" && (pathname === "/" || pathname === "/dashboard"));
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onNavigate}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all
                        ${active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {isAdmin && (
          <div className="mb-4">
            <p className="px-3 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground/80 font-bold">
              Admin
            </p>
            <NavLink
              to="/admin"
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
            >
              <Settings className="h-4 w-4" />
              Admin Panel
            </NavLink>
          </div>
        )}
      </nav>
      <a
        href="mailto:support@future2.online"
        className="flex items-center gap-3 rounded-2xl bg-foreground p-4 text-background hover:opacity-90 transition-opacity"
      >
        <span className="h-9 w-9 grid place-items-center rounded-full bg-background/15">
          <LifeBuoy className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">24/7 Support</p>
          <p className="text-xs font-semibold">Contact us →</p>
        </div>
      </a>
    </div>
  );
}