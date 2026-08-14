import { Search, LogOut, User, Sun, Moon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/format";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import NotificationsBell from "./NotificationsBell";
import MobileNav from "./MobileNav";

export default function Topbar({
  fullName,
  isPremium,
  isAdmin,
}: { fullName?: string | null; isPremium?: boolean; isAdmin?: boolean }) {
  const navigate = useNavigate();
  const [greeting, setGreeting] = useState("Welcome");
  const [light, setLight] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("theme-light"));

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    const stored = localStorage.getItem("bloom-theme");
    if (stored === "light") { document.documentElement.classList.add("theme-light"); setLight(true); }
  }, []);

  const toggleTheme = () => {
    const next = !light;
    document.documentElement.classList.toggle("theme-light", next);
    localStorage.setItem("bloom-theme", next ? "light" : "dark");
    setLight(next);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 -mx-4 lg:-mx-8 px-4 lg:px-8 py-3 backdrop-blur-xl bg-background/70 border-b border-border">
      <div className="flex items-center gap-3">
        <MobileNav isAdmin={isAdmin} />
        <div className="hidden sm:flex flex-col leading-tight">
          <span className="text-xs text-muted-foreground">{greeting},</span>
          <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            {fullName || "Investor"} {isPremium && <span className="pill pill-warn">Premium</span>}
          </span>
        </div>
        <div className="hidden sm:block flex-1 max-w-md ml-auto sm:ml-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search assets, plans, articles…"
              className="pl-9 bg-card border-border h-10 rounded-xl"
            />
          </div>
        </div>
        <div className="ml-auto sm:ml-0" />
        <NotificationsBell />
        <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-xl press" aria-label="Toggle theme">
          {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="grid place-items-center h-10 w-10 shrink-0 rounded-xl bg-gradient-hero text-primary-foreground font-bold text-sm shadow-soft hover:shadow-elevated transition-shadow press">
              {initials(fullName || "U")}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{fullName || "Account"}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/dashboard"><User className="h-4 w-4 mr-2" /> Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-danger focus:text-danger">
              <LogOut className="h-4 w-4 mr-2" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}