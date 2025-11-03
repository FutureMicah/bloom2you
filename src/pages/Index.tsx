import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, Shield, Zap, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import FloatingCoins from "@/components/FloatingCoins";
import CustomCursor from "@/components/CustomCursor";
import { useTimeOfDay, getTimeBasedAmbient } from "@/hooks/useTimeOfDay";

const Index = () => {
  const timeOfDay = useTimeOfDay();
  const timeBasedAmbient = getTimeBasedAmbient(timeOfDay);

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'hsl(var(--bg-0))' }}>
      {/* Custom Cursor */}
      <CustomCursor />
      
      {/* Time-based Ambient Particle Field */}
      <div className="particle-field transition-all duration-1000" 
           style={{ background: timeBasedAmbient }} />
      
      {/* Floating Coins */}
      <FloatingCoins enabled={true} />

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="container mx-auto px-4 py-6 flex justify-between items-center relative z-10"
      >
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 rounded-full flex items-center justify-center glow-primary icon-breathe"
            style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))' }}
          >
            <Sparkles className="text-white w-6 h-6" />
          </motion.div>
          <span className="text-3xl font-bold gradient-text">FUTURE 2.0</span>
        </div>
        <Link to="/auth">
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button variant="glass" className="hover-lift">
              Launch App
            </Button>
          </motion.div>
        </Link>
      </motion.header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20 relative z-10">
        <div className="text-center max-w-5xl mx-auto space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="space-y-4"
          >
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-primary text-sm uppercase tracking-widest font-semibold"
            >
              Trade. Earn. Evolve.
            </motion.p>
            <h1 className="text-6xl md:text-8xl font-bold leading-tight tracking-tight">
              The Next Evolution
              <motion.span
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="block mt-3 gradient-text"
              >
                of Crypto & Finance
              </motion.span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed"
          >
            Experience the luxury of seamless crypto trading, staking, and P2P exchanges 
            in a platform that feels like pure elegance.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6"
          >
            <Link to="/auth">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button size="lg" className="group glow-primary">
                  Launch App 
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </motion.div>
            </Link>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button size="lg" variant="glass" className="hover-lift">
                Watch Demo
              </Button>
            </motion.div>
          </motion.div>
        </div>

        {/* Features Grid */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.7 }}
          className="grid md:grid-cols-3 gap-6 mt-32 max-w-6xl mx-auto"
        >
          <motion.div
            whileHover={{ y: -8 }}
            className="glass-panel rounded-3xl p-8 space-y-6 group cursor-pointer border-primary/20 hover:border-primary quantum-ripple"
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform glow-primary icon-breathe"
              style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))' }}
            >
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold gradient-text">Investment Plans</h3>
            <p className="text-muted-foreground leading-relaxed">
              Bronze, Silver, and Gold tiers with guaranteed ROI up to 10%. Your wealth, amplified.
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -8 }}
            className="glass-panel rounded-3xl p-8 space-y-6 group cursor-pointer border-primary/20 hover:border-primary quantum-ripple"
          >
            <div className="w-16 h-16 rounded-2xl bg-[hsl(var(--accent))] flex items-center justify-center group-hover:scale-110 transition-transform glow-primary icon-breathe">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold gradient-text">Bank-Grade Security</h3>
            <p className="text-muted-foreground leading-relaxed">
              Military-level encryption. Multi-signature wallets. Your assets, fortified.
            </p>
          </motion.div>

          <motion.div
            whileHover={{ y: -8 }}
            className="glass-panel rounded-3xl p-8 space-y-6 group cursor-pointer border-2 border-[hsl(var(--premium-gold))]/50 hover:border-[hsl(var(--premium-gold))] shimmer"
          >
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"
              style={{ 
                background: 'linear-gradient(90deg, hsl(var(--premium-gold)), hsl(var(--premium-glow)))',
                boxShadow: '0 0 40px hsl(var(--premium-gold) / 0.3)'
              }}
            >
              <Zap className="w-8 h-8 text-[hsl(var(--bg-0))]" />
            </motion.div>
            <h3 className="text-2xl font-bold gradient-premium-text">Premium Elite</h3>
            <p className="text-muted-foreground leading-relaxed">
              Unlock spot trading, multi-wallets, KYC fast-track. Exclusivity awaits.
            </p>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer tagline */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="container mx-auto px-4 py-12 text-center relative z-10"
      >
        <p className="text-muted-foreground text-sm">
          Powered by blockchain technology • Secured by innovation • Built for the future
        </p>
      </motion.div>
    </div>
  );
};

export default Index;
