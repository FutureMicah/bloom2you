import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import FloatingNav from "./FloatingNav";
import ChatWidget from "@/components/chat/ChatWidget";
import AccountStatusGate from "./AccountStatusGate";
import Aurora from "./Aurora";
import AmbientField from "@/components/motion/AmbientField";
import CustomCursor from "@/components/CustomCursor";

interface ShellProfile {
  full_name?: string | null;
  is_premium?: boolean | null;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ShellProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: p }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("full_name, is_premium").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "super_admin"]).limit(1),
      ]);
      setProfile(p || {});
      setIsAdmin(Array.isArray(roles) ? roles.length > 0 : !!roles);
    })();
  }, []);

  return (
    <div className="relative min-h-screen bg-background text-foreground flex">
      <Aurora />
      <AmbientField />
      <div className="pointer-events-none fixed inset-0 -z-10 heartbeat-veil" aria-hidden />
      <div className="hidden lg:block"><CustomCursor /></div>
      <Sidebar isAdmin={isAdmin} />
      <div className="flex-1 min-w-0">
        <div className="px-4 lg:px-8">
          <Topbar fullName={profile?.full_name} isPremium={!!profile?.is_premium} isAdmin={isAdmin} />
          <main className="py-6 lg:py-8 pb-28 lg:pb-8 max-w-[1400px] mx-auto">
            <AccountStatusGate>{children}</AccountStatusGate>
          </main>
        </div>
      </div>
      <FloatingNav />
      <ChatWidget />
    </div>
  );
}