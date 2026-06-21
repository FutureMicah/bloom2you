import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { initials } from "@/lib/format";
import { User, Mail, Phone, Calendar, BadgeCheck, AlertCircle, Copy } from "lucide-react";
import { Link } from "react-router-dom";

export default function Profile() {
  const [profile, setProfile] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email || "");
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      setProfile(data);
      setFullName(data?.full_name || "");
      setPhone(data?.phone || "");
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ full_name: fullName, phone }).eq("id", user.id);
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: "Profile updated" });
  };

  const kycStatus = profile?.kyc_status || "unverified";

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <header className="rounded-3xl bg-card shadow-md p-6 flex items-center gap-5">
          <div className="h-16 w-16 rounded-full bg-gradient-hero text-primary-foreground grid place-items-center text-xl font-extrabold">
            {initials(fullName || email)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">{fullName || "Investor"}</h1>
            <p className="text-sm text-muted-foreground truncate">{email}</p>
            <div className="flex gap-2 mt-2 flex-wrap">
              {profile?.is_premium && <span className="pill pill-warn"><BadgeCheck className="h-3 w-3" />Premium</span>}
              <span className={`pill ${kycStatus === "approved" ? "pill-success" : kycStatus === "pending" ? "pill-info" : "pill-danger"}`}>
                KYC: {kycStatus}
              </span>
            </div>
            {profile?.bloom_id && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-muted px-3 py-1.5">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Bloom ID</span>
                <span className="font-mono text-sm font-bold">{profile.bloom_id}</span>
                <button
                  onClick={() => { navigator.clipboard.writeText(profile.bloom_id); toast({ title: "Bloom ID copied" }); }}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Copy Bloom ID"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </header>

        {kycStatus !== "approved" && (
          <div className="rounded-2xl bg-warning/10 border border-warning/30 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-sm">Complete KYC verification</p>
              <p className="text-xs text-muted-foreground mt-0.5">Unlock withdrawals and premium features by verifying your identity.</p>
            </div>
            <Button asChild size="sm"><Link to="/kyc">Verify</Link></Button>
          </div>
        )}

        <section className="rounded-3xl bg-card shadow-md p-6">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2"><User className="h-4 w-4" /> Personal information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Full name</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Email</Label><Input value={email} disabled className="bg-muted" /></div>
            <div className="space-y-1.5"><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 000 0000" /></div>
            <div className="space-y-1.5"><Label>Member since</Label><Input value={profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : "—"} disabled className="bg-muted" /></div>
          </div>
          <Button onClick={save} disabled={saving} className="mt-5">{saving ? "Saving…" : "Save changes"}</Button>
        </section>

        <section className="rounded-3xl bg-card shadow-md p-6">
          <h2 className="text-base font-bold mb-4">Quick links</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <QuickLink to="/security" icon={BadgeCheck} title="Security & KYC" desc="2FA, password, identity verification" />
            <QuickLink to="/referrals" icon={User} title="Referrals" desc="Invite friends, earn commissions" />
            <QuickLink to="/history" icon={Calendar} title="Transaction history" desc="Deposits, withdrawals, trades" />
            <QuickLink to="/alerts" icon={Mail} title="Notifications" desc="Price alerts & preferences" />
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function QuickLink({ to, icon: Icon, title, desc }: { to: string; icon: any; title: string; desc: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-2xl bg-muted/50 hover:bg-muted p-4 transition-colors">
      <span className="h-10 w-10 grid place-items-center rounded-full bg-foreground text-background"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0"><p className="font-bold text-sm truncate">{title}</p><p className="text-xs text-muted-foreground truncate">{desc}</p></div>
    </Link>
  );
}