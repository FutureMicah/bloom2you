import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Copy, Gift, Users, DollarSign, Share2 } from "lucide-react";
import { fmtUSD } from "@/lib/format";

export default function Referrals() {
  const [code, setCode] = useState<string>("");
  const [stats, setStats] = useState({ count: 0, earnings: 0 });
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from("profiles").select("referral_code").eq("id", user.id).maybeSingle();
      setCode(profile?.referral_code || "");
      const { data: refs } = await supabase.from("referrals").select("id").eq("referrer_id", user.id);
      setStats({ count: refs?.length || 0, earnings: 0 });
    })();
  }, []);

  const link = code ? `${window.location.origin}/auth?ref=${code}` : "";

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied` });
  };

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Join Bloom", text: "Trade crypto with me on Bloom", url: link }); } catch {}
    } else copy(link, "Link");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="rounded-3xl bg-gradient-hero text-primary-foreground p-6 sm:p-8 shadow-md relative overflow-hidden">
          <div className="relative z-10">
            <span className="h-10 w-10 grid place-items-center rounded-full bg-background/15 mb-3"><Gift className="h-5 w-5" /></span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Refer & Earn</h1>
            <p className="text-sm sm:text-base text-primary-foreground/80 mt-2 max-w-md">
              Earn up to 40% commission on every trade your friends make. Forever.
            </p>
          </div>
          <div className="pointer-events-none absolute -bottom-20 -right-10 w-80 h-80 rounded-full bg-primary-foreground/10 blur-3xl" />
        </header>

        <div className="grid sm:grid-cols-3 gap-3">
          <StatTile icon={Users} label="Total Referrals" value={String(stats.count)} />
          <StatTile icon={DollarSign} label="Total Earned" value={fmtUSD(stats.earnings)} />
          <StatTile icon={Gift} label="Commission Tier" value="40%" />
        </div>

        <section className="rounded-3xl bg-card shadow-md p-6">
          <h2 className="text-base font-bold mb-4">Your invite</h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Referral code</label>
              <div className="flex gap-2 mt-1.5">
                <div className="flex-1 rounded-xl bg-muted px-4 py-3 font-mono font-bold tracking-widest">{code || "—"}</div>
                <Button variant="outline" size="icon" className="h-12 w-12" onClick={() => copy(code, "Code")}><Copy className="h-4 w-4" /></Button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Referral link</label>
              <div className="flex gap-2 mt-1.5">
                <div className="flex-1 rounded-xl bg-muted px-4 py-3 text-sm truncate">{link || "—"}</div>
                <Button variant="outline" size="icon" className="h-12 w-12" onClick={() => copy(link, "Link")}><Copy className="h-4 w-4" /></Button>
              </div>
            </div>
            <Button onClick={share} className="w-full h-12 mt-2"><Share2 className="h-4 w-4 mr-2" /> Share invite</Button>
          </div>
        </section>

        <section className="rounded-3xl bg-card shadow-md p-6">
          <h2 className="text-base font-bold mb-4">Commission tiers</h2>
          <div className="space-y-2">
            {[{ t: "Bronze", r: "0-9 referrals", c: "20%" }, { t: "Silver", r: "10-49 referrals", c: "30%" }, { t: "Gold", r: "50+ referrals", c: "40%" }].map((tier) => (
              <div key={tier.t} className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-3">
                <div><p className="font-bold">{tier.t}</p><p className="text-xs text-muted-foreground">{tier.r}</p></div>
                <p className="text-lg font-extrabold text-success">{tier.c}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card shadow-sm p-5">
      <Icon className="h-5 w-5 text-primary mb-2" />
      <p className="text-xs text-muted-foreground font-semibold uppercase tracking-widest">{label}</p>
      <p className="text-2xl font-extrabold num-tabular mt-1">{value}</p>
    </div>
  );
}