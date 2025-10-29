import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, Shield, Zap, Sparkles } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen gradient-dark relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse delay-700"></div>
      </div>

      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full gradient-primary glow-effect flex items-center justify-center animate-pulse">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <span className="text-3xl font-bold text-gradient">FUTURE 2.0</span>
        </div>
        <Link to="/auth">
          <Button variant="glass" className="hover-lift">
            Launch App
          </Button>
        </Link>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20 relative z-10">
        <div className="text-center max-w-5xl mx-auto space-y-10">
          <div className="space-y-4">
            <p className="text-accent text-sm uppercase tracking-widest font-semibold">Trade. Earn. Evolve.</p>
            <h1 className="text-6xl md:text-8xl font-bold leading-tight tracking-tight">
              The Next Evolution
              <span className="block mt-3 text-gradient">of Crypto & Finance</span>
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Experience the luxury of seamless crypto trading, staking, and P2P exchanges 
            in a platform that feels like pure elegance.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
            <Link to="/auth">
              <Button size="lg" className="group">
                Launch App 
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Button size="lg" variant="glass" className="hover-lift">
              Watch Demo
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mt-32 max-w-6xl mx-auto">
          <div className="glass-panel rounded-3xl p-8 space-y-6 hover-lift group cursor-pointer">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center group-hover:scale-110 transition-transform glow-effect">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold">Investment Plans</h3>
            <p className="text-muted-foreground leading-relaxed">
              Bronze, Silver, and Gold tiers with guaranteed ROI up to 10%. Your wealth, amplified.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-8 space-y-6 hover-lift group cursor-pointer">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_40px_rgba(20,184,166,0.4)]">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold">Bank-Grade Security</h3>
            <p className="text-muted-foreground leading-relaxed">
              Military-level encryption. Multi-signature wallets. Your assets, fortified.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-8 space-y-6 hover-lift group cursor-pointer border-gradient">
            <div className="w-16 h-16 rounded-2xl gradient-gold flex items-center justify-center group-hover:scale-110 transition-transform gold-glow">
              <Zap className="w-8 h-8 text-gold-foreground" />
            </div>
            <h3 className="text-2xl font-bold">Premium Elite</h3>
            <p className="text-muted-foreground leading-relaxed">
              Unlock spot trading, multi-wallets, KYC fast-track. Exclusivity awaits.
            </p>
          </div>
        </div>
      </main>

      {/* Footer tagline */}
      <div className="container mx-auto px-4 py-12 text-center relative z-10">
        <p className="text-muted-foreground text-sm">
          Powered by blockchain technology • Secured by innovation • Built for the future
        </p>
      </div>
    </div>
  );
};

export default Index;
