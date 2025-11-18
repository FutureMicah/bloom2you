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
import { motion } from "framer-motion";
import FloatingCoins from "@/components/FloatingCoins";
import CustomCursor from "@/components/CustomCursor";
import { useMoodSystem, useMoodBackground, useMoodGlow } from "@/hooks/useMoodSystem";
import { useTimeOfDay, getTimeBasedAmbient } from "@/hooks/useTimeOfDay";
import MarketChart from "@/components/MarketChart";
import Leaderboard from "@/components/Leaderboard";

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
  
  const mood = useMoodSystem((state) => state.mood);
  const moodBackground = useMoodBackground(mood);
  const moodGlow = useMoodGlow(mood);
  const timeOfDay = useTimeOfDay();
  const timeBasedAmbient = getTimeBasedAmbient(timeOfDay);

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
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: 'hsl(var(--bg-0))' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <TrendingUp className="w-12 h-12 text-primary glow-primary" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden transition-all duration-1000" 
         style={{ background: moodBackground }}>
      {/* Custom Cursor */}
      <CustomCursor />
      
      {/* Time-based Ambient Layer */}
      <div className="particle-field transition-all duration-1000" 
           style={{ background: timeBasedAmbient }} />
      
      {/* Floating Coins Canvas */}
      <FloatingCoins enabled={true} />
      
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel border-b border-border/50 sticky top-0 z-50"
      >
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="w-11 h-11 rounded-full flex items-center justify-center glow-primary icon-breathe"
              style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))' }}
            >
              <TrendingUp className="text-white w-6 h-6" />
            </motion.div>
            <span className="text-2xl font-bold gradient-text">FUTURE 2.0</span>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link to="/admin">
                <Button variant="outline" size="sm" className="gap-2 glass-panel border-primary/30 hover:border-primary">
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
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 relative z-10">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <p className="text-primary text-sm uppercase tracking-widest mb-2">Dashboard</p>
          <h1 className="text-5xl font-bold mb-3">
            Welcome back, <span className="gradient-text">{profile?.full_name || "User"}</span>
            {profile?.is_premium && (
              <motion.span
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="inline-block ml-2"
              >
                <Crown className="w-10 h-10 text-[hsl(var(--premium-gold))]" />
              </motion.span>
            )}
          </h1>
          <p className="text-muted-foreground flex items-center gap-2">
            {profile?.is_premium ? (
              <span className="inline-flex items-center gap-2 glass-panel px-4 py-2 rounded-full glow-premium">
                <Crown className="w-4 h-4 text-[hsl(var(--premium-gold))]" />
                <span className="gradient-premium-text font-semibold">Elite Member</span>
              </span>
            ) : (
              <span>Standard Account</span>
            )}
          </p>
        </motion.div>

        {/* Balance Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card 
            className={`mb-10 border-0 text-white hover-lift pulse-heartbeat ${profile?.is_premium ? 'glow-premium' : 'glow-primary'}`}
            style={{ 
              background: profile?.is_premium 
                ? 'linear-gradient(135deg, hsl(var(--premium-gold)), hsl(var(--premium-glow)))' 
                : 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))',
              boxShadow: moodGlow
            }}
          >
            <CardHeader>
              <CardTitle className="text-3xl flex items-center gap-2">
                <Wallet className="w-7 h-7" />
                Account Balance
              </CardTitle>
              <CardDescription className="text-white/80">Your available funds</CardDescription>
            </CardHeader>
            <CardContent>
              <motion.div
                className="text-6xl font-bold tracking-tight"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                ${Number(profile?.balance || 0).toFixed(2)}
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h2 className="text-2xl font-bold mb-6 gradient-text">Quick Actions</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            <Link to="/investments" className="block">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                <Card className="glass-panel hover-lift cursor-pointer group h-full border-primary/20 hover:border-primary quantum-ripple">
                  <CardContent className="pt-8 text-center space-y-4">
                    <div
                      className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform glow-primary icon-breathe"
                      style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))' }}
                    >
                      <LayoutDashboard className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl mb-1">Investment Plans</h3>
                      <p className="text-sm text-muted-foreground">Browse & invest</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>

            <Link to="/deposits" className="block">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                <Card className="glass-panel hover-lift cursor-pointer group h-full border-primary/20 hover:border-primary quantum-ripple">
                  <CardContent className="pt-8 text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-[hsl(var(--accent))] flex items-center justify-center group-hover:scale-110 transition-transform glow-primary icon-breathe">
                      <ArrowUpCircle className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl mb-1">Deposit</h3>
                      <p className="text-sm text-muted-foreground">Add funds</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>

            <Link to="/withdrawals" className="block">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                <Card className="glass-panel hover-lift cursor-pointer group h-full border-primary/20 hover:border-primary quantum-ripple">
                  <CardContent className="pt-8 text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-[hsl(var(--accent))] flex items-center justify-center group-hover:scale-110 transition-transform glow-primary icon-breathe">
                      <ArrowDownCircle className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-xl mb-1">Withdraw</h3>
                      <p className="text-sm text-muted-foreground">Cash out</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>

            <Link to="/premium" className="block">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                className="shimmer"
              >
                <Card className={`glass-panel hover-lift cursor-pointer group h-full border-2 ${profile?.is_premium ? 'border-[hsl(var(--premium-gold))] glow-premium' : 'border-[hsl(var(--premium-gold))]/50'}`}>
                  <CardContent className="pt-8 text-center space-y-4">
                    <motion.div
                      animate={{ rotate: profile?.is_premium ? [0, 360] : 0 }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"
                      style={{ 
                        background: 'linear-gradient(90deg, hsl(var(--premium-gold)), hsl(var(--premium-glow)))',
                        boxShadow: '0 0 40px hsl(var(--premium-gold) / 0.3)'
                      }}
                    >
                      <Crown className="w-8 h-8 text-[hsl(var(--bg-0))]" />
                    </motion.div>
                    <div>
                      <h3 className="font-bold text-xl mb-1 gradient-premium-text">Premium</h3>
                      <p className="text-sm text-muted-foreground">
                        {profile?.is_premium ? "Active" : "Upgrade now"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </Link>
          </div>
        </motion.div>

        {/* Main Content - Two Column Layout */}
        <div className="grid lg:grid-cols-3 gap-6 mb-12">
          {/* Left Column - Market Chart & Leaderboard */}
          <div className="lg:col-span-2 space-y-6">
            <MarketChart />
            <Leaderboard />
          </div>

          {/* Right Column - Features Status */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h2 className="text-2xl font-bold mb-6 gradient-text">Available Features</h2>
            <Card className="glass-luxury">
              <CardHeader>
                <CardTitle className="text-2xl">Your Access Level</CardTitle>
                <CardDescription>Features unlocked with your account</CardDescription>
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
          </motion.div>
        </div>
      </main>
    </div>
  );
};

const FeatureItem = ({ title, unlocked }: { title: string; unlocked: boolean }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    whileHover={{ x: 4 }}
    className="flex items-center justify-between p-4 rounded-2xl glass-panel hover-lift"
  >
    <span className="font-medium text-base">{title}</span>
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 200 }}
    >
      {unlocked ? (
        <div className="flex items-center gap-2 text-primary glow-primary">
          <Unlock className="w-5 h-5" />
          <span className="text-sm font-semibold">Unlocked</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Lock className="w-5 h-5" />
          <span className="text-sm">Premium Only</span>
        </div>
      )}
    </motion.div>
  </motion.div>
);

export default Dashboard;
