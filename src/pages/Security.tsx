import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Shield, Lock, Smartphone, KeyRound, Fingerprint, LogOut } from "lucide-react";

export default function Security() {
  const [email, setEmail] = useState("");
  const [twoFA, setTwoFA] = useState(false);
  const [loginAlerts, setLoginAlerts] = useState(true);
  const [withdrawalConfirm, setWithdrawalConfirm] = useState(true);
  const [newPwd, setNewPwd] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setEmail(user?.email || ""));
  }, []);

  const changePassword = async () => {
    if (newPwd.length < 8) return toast({ title: "Password too short", variant: "destructive" });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    setBusy(false);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Password updated" });
    setNewPwd("");
  };

  const signOutAll = async () => {
    await supabase.auth.signOut({ scope: "global" });
    toast({ title: "Signed out everywhere" });
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <header>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2"><Shield className="h-6 w-6 text-primary" /> Security</h1>
          <p className="text-sm text-muted-foreground mt-1">Protect your account with strong authentication.</p>
        </header>

        <section className="rounded-3xl bg-card shadow-md p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2"><Lock className="h-4 w-4" /> Password</h2>
          <div className="space-y-1.5"><Label>Email</Label><Input value={email} disabled className="bg-muted" /></div>
          <div className="space-y-1.5"><Label>New password</Label><Input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} placeholder="Min 8 characters" /></div>
          <Button onClick={changePassword} disabled={busy || !newPwd}>{busy ? "Updating…" : "Update password"}</Button>
        </section>

        <section className="rounded-3xl bg-card shadow-md p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2"><Fingerprint className="h-4 w-4" /> Two-factor authentication</h2>
          <Toggle icon={Smartphone} title="Authenticator app (TOTP)" desc="Use Google Authenticator, Authy, or 1Password" checked={twoFA} onChange={setTwoFA} />
          <Toggle icon={KeyRound} title="Withdrawal password" desc="Require additional confirmation for every withdrawal" checked={withdrawalConfirm} onChange={setWithdrawalConfirm} />
        </section>

        <section className="rounded-3xl bg-card shadow-md p-6 space-y-4">
          <h2 className="text-base font-bold">Notifications</h2>
          <Toggle icon={Shield} title="Login alerts" desc="Email me when a new device signs in" checked={loginAlerts} onChange={setLoginAlerts} />
        </section>

        <section className="rounded-3xl bg-card shadow-md p-6 space-y-4">
          <h2 className="text-base font-bold">Active sessions</h2>
          <p className="text-sm text-muted-foreground">Sign out of every device where your account is currently signed in.</p>
          <Button variant="outline" onClick={signOutAll}><LogOut className="h-4 w-4 mr-2" /> Sign out everywhere</Button>
        </section>
      </div>
    </AppShell>
  );
}

function Toggle({ icon: Icon, title, desc, checked, onChange }: { icon: any; title: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-muted/50 p-4">
      <span className="h-10 w-10 grid place-items-center rounded-full bg-foreground text-background"><Icon className="h-4 w-4" /></span>
      <div className="flex-1 min-w-0"><p className="font-bold text-sm">{title}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}