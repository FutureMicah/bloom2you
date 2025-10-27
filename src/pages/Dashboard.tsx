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
    <div className="min-h-screen gradient-dark">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/20 border-2 border-primary glow-effect flex items-center justify-center">
              <TrendingUp className="text-primary w-6 h-6" />
            </div>
            <span className="text-2xl font-bold text-primary">Future 2.0</span>
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <Link to="/admin">
                <Button variant="outline" className="gap-2">
                  <SettingsIcon className="w-4 h-4" />
                  Admin Panel
                </Button>
              </Link>
            )}
            <Button variant="ghost" onClick={handleLogout} className="gap-2">
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Welcome, {profile?.full_name || "User"}</h1>
          <p className="text-muted-foreground">
            Status: {profile?.is_premium ? (
              <span className="text-primary font-semibold">Premium Member 👑</span>
            ) : (
              <span>Free Account</span>
            )}
          </p>
        </div>

        {/* Balance Card */}
        <Card className="mb-8 bg-gradient-primary border-0 text-primary-foreground">
          <CardHeader>
            <CardTitle className="text-2xl">Account Balance</CardTitle>
            <CardDescription className="text-primary-foreground/80">Your available funds</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold">${Number(profile?.balance || 0).toFixed(2)}</div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link to="/investments">
            <Card className="cursor-pointer hover:border-primary transition-colors bg-card border-border">
              <CardContent className="pt-6 text-center">
                <LayoutDashboard className="w-12 h-12 mx-auto mb-4 text-primary" />
                <h3 className="font-semibold">Investment Plans</h3>
                <p className="text-sm text-muted-foreground">Browse & invest</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/deposits">
            <Card className="cursor-pointer hover:border-primary transition-colors bg-card border-border">
              <CardContent className="pt-6 text-center">
                <ArrowUpCircle className="w-12 h-12 mx-auto mb-4 text-primary" />
                <h3 className="font-semibold">Deposit</h3>
                <p className="text-sm text-muted-foreground">Add funds</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/withdrawals">
            <Card className="cursor-pointer hover:border-primary transition-colors bg-card border-border">
              <CardContent className="pt-6 text-center">
                <ArrowDownCircle className="w-12 h-12 mx-auto mb-4 text-primary" />
                <h3 className="font-semibold">Withdraw</h3>
                <p className="text-sm text-muted-foreground">Cash out</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/premium">
            <Card className="cursor-pointer hover:border-primary transition-colors bg-card border-border">
              <CardContent className="pt-6 text-center">
                <Crown className="w-12 h-12 mx-auto mb-4 text-primary" />
                <h3 className="font-semibold">Premium</h3>
                <p className="text-sm text-muted-foreground">
                  {profile?.is_premium ? "Active" : "Upgrade now"}
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Features Status */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Available Features</CardTitle>
            <CardDescription>Your current access level</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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
  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
    <span className="font-medium">{title}</span>
    {unlocked ? (
      <div className="flex items-center gap-2 text-primary">
        <Unlock className="w-5 h-5" />
        <span className="text-sm font-semibold">Unlocked</span>
      </div>
    ) : (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Lock className="w-5 h-5" />
        <span className="text-sm">Locked</span>
      </div>
    )}
  </div>
);

export default Dashboard;
