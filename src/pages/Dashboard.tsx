import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp,
  Wallet,
  Lock,
  Unlock,
  LayoutDashboard,
  ArrowUpCircle,
  ArrowDownCircle,
  Crown,
  LogOut,
  Settings as SettingsIcon,
} from "lucide-react";

interface Profile {
  is_premium: boolean;
  premium_since: string | null;
  balance: number;
  full_name: string;
}

const Dashboard = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchProfile();
    checkAdminRole();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkAdminRole = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .single();

      setIsAdmin(!!data);
    } catch (error) {
      // Not an admin
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen bg-background">Loading...</div>;
  }

  return (
    <div className="min-h-screen gradient-dark relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
      </div>

      {/* Header */}
      <header className="glass-panel border-b border-border/50 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full gradient-primary glow-effect flex items-center justify-center">
              <TrendingUp className="text-white w-6 h-6" />
            </div>
            <span className="text-2xl font-bold text-gradient">FUTURE 2.0</span>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link to="/admin">
                <Button variant="glass" size="sm" className="gap-2">
                  <SettingsIcon className="w-4 h-4" />
                  Admin
                </Button>
              </Link>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2">
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 relative z-10">
        {/* Welcome Section */}
        <div className="mb-12">
          <p className="text-accent text-sm uppercase tracking-widest mb-2">Dashboard</p>
          <h1 className="text-5xl font-bold mb-3">
            Welcome back, <span className="text-gradient">{profile?.full_name || "User"}</span> 🔥
          </h1>
          <p className="text-muted-foreground flex items-center gap-2">
            {profile?.is_premium ? (
              <>
                <span className="inline-flex items-center gap-2 glass-panel px-4 py-2 rounded-full">
                  <Crown className="w-4 h-4 text-gold" />
                  <span className="text-gold font-semibold">Elite Member</span>
                </span>
              </>
            ) : (
              <span>Standard Account</span>
            )}
          </p>
        </div>

        {/* Balance Card */}
        <Card className="mb-10 gradient-primary border-0 text-white glow-effect hover-lift">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Wallet className="w-7 h-7" />
              Account Balance
            </CardTitle>
            <CardDescription className="text-white/80">Your available funds</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-bold tracking-tight">
              ${Number(profile?.balance || 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          <Link to="/investments" className="block">
            <Card className="glass-panel hover-lift cursor-pointer group border-gradient h-full">
              <CardContent className="pt-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl gradient-primary flex items-center justify-center group-hover:scale-110 transition-transform glow-effect">
                  <LayoutDashboard className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xl mb-1">Investment Plans</h3>
                  <p className="text-sm text-muted-foreground">Browse & invest</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/deposits" className="block">
            <Card className="glass-panel hover-lift cursor-pointer group h-full">
              <CardContent className="pt-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-accent to-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_40px_rgba(20,184,166,0.4)]">
                  <ArrowUpCircle className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xl mb-1">Deposit</h3>
                  <p className="text-sm text-muted-foreground">Add funds</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/withdrawals" className="block">
            <Card className="glass-panel hover-lift cursor-pointer group h-full">
              <CardContent className="pt-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_40px_rgba(168,85,247,0.4)]">
                  <ArrowDownCircle className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xl mb-1">Withdraw</h3>
                  <p className="text-sm text-muted-foreground">Cash out</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/premium" className="block">
            <Card className={`glass-panel hover-lift cursor-pointer group h-full ${profile?.is_premium ? 'border-gold gold-glow' : ''}`}>
              <CardContent className="pt-8 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl gradient-gold flex items-center justify-center group-hover:scale-110 transition-transform gold-glow">
                  <Crown className="w-8 h-8 text-gold-foreground" />
                </div>
                <div>
                  <h3 className="font-bold text-xl mb-1">Premium</h3>
                  <p className="text-sm text-muted-foreground">
                    {profile?.is_premium ? "Active" : "Upgrade now"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Features Status */}
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle className="text-2xl">Available Features</CardTitle>
            <CardDescription>Your current access level</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <FeatureItem title="Basic Wallet" unlocked />
            <FeatureItem title="Investment Plans" unlocked />
            <FeatureItem title="Transaction History" unlocked />
            <FeatureItem title="Exchange (Spot Trading)" unlocked={profile?.is_premium || false} />
            <FeatureItem title="Multi-Wallets & API Keys" unlocked={profile?.is_premium || false} />
            <FeatureItem title="KYC Fast-Track" unlocked={profile?.is_premium || false} />
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

const FeatureItem = ({ title, unlocked }: { title: string; unlocked: boolean }) => (
  <div className="flex items-center justify-between p-4 rounded-2xl glass-panel hover-lift">
    <span className="font-medium text-base">{title}</span>
    {unlocked ? (
      <div className="flex items-center gap-2 text-accent">
        <Unlock className="w-5 h-5" />
        <span className="text-sm font-semibold">Unlocked</span>
      </div>
    ) : (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Lock className="w-5 h-5" />
        <span className="text-sm">Premium Only</span>
      </div>
    )}
  </div>
);

export default Dashboard;
