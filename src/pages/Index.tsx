import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  ArrowRight, TrendingUp, Shield, Sparkles, BookOpen, Target, LogIn,
  Wallet, Globe, Lock, CheckCircle2, Star, Crown, LineChart,
} from "lucide-react";
import Logo from "@/components/bloom/Logo";
import { fmtUSD } from "@/lib/format";
import PortfolioChart from "@/components/dashboard/PortfolioChart";
import AllocationDonut from "@/components/dashboard/AllocationDonut";
import MarketTicker from "@/components/dashboard/MarketTicker";

const Index = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="container mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#markets" className="text-muted-foreground hover:text-foreground transition-colors">Markets</a>
            <a href="#learn" className="text-muted-foreground hover:text-foreground transition-colors">Learn</a>
            <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost" size="sm" className="hidden sm:inline-flex">Log in</Button></Link>
            <Link to="/auth"><Button size="sm" className="rounded-xl bg-foreground text-background hover:bg-foreground/90">Get started</Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 lg:px-8 pt-12 lg:pt-20 pb-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="pill pill-success mb-5">
              <Sparkles className="h-3 w-3" /> Powered by Bloom AI
            </span>
            <h1 className="font-display text-5xl lg:text-7xl font-extrabold tracking-tight leading-[1.05]">
              Grow your money,{" "}
              <span className="text-primary">like nature intended.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl leading-relaxed">
              Invest in crypto, trade live markets, set goals and let Bloom AI guide every move — all in one
              luxuriously simple dashboard.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/auth">
                <Button size="lg" className="rounded-xl bg-foreground text-background hover:bg-foreground/90">
                  Open free account <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button size="lg" variant="outline" className="rounded-xl">
                  <LogIn className="h-4 w-4 mr-1.5" /> Log in
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-primary" /> Bank-grade security</div>
              <div className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-primary" /> 50+ assets</div>
              <div className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-primary" /> 2FA protected</div>
            </div>
          </motion.div>

          {/* Hero mock dashboard */}
          <motion.div
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="absolute -inset-6 bg-gradient-hero opacity-10 blur-3xl rounded-[3rem]" />
            <div className="relative surface-card p-5 shadow-floating">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs text-muted-foreground">Net worth</p>
                  <p className="font-display text-2xl font-extrabold num-tabular">{fmtUSD(48234.91)}</p>
                </div>
                <span className="pill pill-success"><TrendingUp className="h-3 w-3" /> +12.4%</span>
              </div>
              <div className="surface-dark rounded-2xl p-4 mb-3">
                <PortfolioChart height={150} color="hsl(var(--primary-glow))" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "BTC", val: "+2.4%", color: "text-success" },
                  { label: "ETH", val: "+1.1%", color: "text-success" },
                  { label: "SOL", val: "-0.7%", color: "text-danger" },
                ].map((c) => (
                  <div key={c.label} className="rounded-xl bg-accent p-3">
                    <p className="text-[10px] text-muted-foreground">{c.label}</p>
                    <p className={`text-sm font-bold num-tabular ${c.color}`}>{c.val}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 surface-card p-4 shadow-elevated hidden md:block">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">AI insight</p>
              </div>
              <p className="text-xs font-semibold leading-tight max-w-[200px]">You're outpacing 78% of users this month 🌱</p>
            </div>
          </motion.div>
        </div>
      </section>

      <MarketTicker />

      {/* Features */}
      <section id="features" className="container mx-auto px-4 lg:px-8 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs uppercase tracking-widest text-primary font-bold mb-2">Everything you need</p>
          <h2 className="font-display text-4xl lg:text-5xl font-extrabold tracking-tight">
            One platform.<br />Every way to grow.
          </h2>
          <p className="mt-3 text-muted-foreground">From smart investing to live trading, Bloom replaces a dozen apps.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: TrendingUp, title: "Investment plans", body: "Bronze, silver and gold tiers earning 5–10% ROI with daily compound.", tone: "primary" },
            { icon: LineChart, title: "Live markets", body: "Real-time prices, sparkline charts and instant trade execution like Webull.", tone: "blue" },
            { icon: Sparkles, title: "AI insights", body: "Bloom AI reads your portfolio and gives clear, personal next-best moves.", tone: "amber" },
            { icon: Target, title: "Goals", body: "Set savings, retirement or vacation goals and track progress visually.", tone: "violet" },
            { icon: BookOpen, title: "Learning hub", body: "NerdWallet-style articles teach crypto, DeFi and risk management.", tone: "primary" },
            { icon: Shield, title: "Bank-grade security", body: "Encrypted wallets, RLS-protected data, audit trails and 2FA-ready.", tone: "blue" },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.05 }}
              className="surface-card p-6 hover-lift"
            >
              <div className={`mb-4 grid h-12 w-12 place-items-center rounded-2xl ${
                f.tone === "primary" ? "bg-gradient-hero text-primary-foreground shadow-glow" :
                f.tone === "blue" ? "bg-blue-50 text-blue-600" :
                f.tone === "amber" ? "bg-amber-50 text-amber-600" :
                "bg-violet-50 text-violet-600"
              }`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-lg mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats strip */}
      <section className="container mx-auto px-4 lg:px-8 py-10">
        <div className="surface-dark p-8 md:p-12 grid md:grid-cols-4 gap-8 text-center md:text-left">
          {[
            { v: "$2.4B+", l: "Volume traded" },
            { v: "180+", l: "Countries" },
            { v: "98.2%", l: "User satisfaction" },
            { v: "24/7", l: "AI support" },
          ].map((s) => (
            <div key={s.l}>
              <p className="font-display text-4xl font-extrabold text-white num-tabular">{s.v}</p>
              <p className="text-sm text-white/70 mt-1">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Markets visual */}
      <section id="markets" className="container mx-auto px-4 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs uppercase tracking-widest text-primary font-bold mb-2">Live markets</p>
            <h2 className="font-display text-4xl font-extrabold tracking-tight">
              Trade what's moving — see it before everyone else.
            </h2>
            <p className="mt-3 text-muted-foreground">Watchlists, candle charts, and real-time alerts. Built for serious investors.</p>
            <ul className="mt-6 space-y-3">
              {[
                "Real-time websocket prices",
                "Custom watchlists across 50+ assets",
                "AI-powered breakout alerts",
                "One-tap buy/sell from anywhere",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="h-4.5 w-4.5 text-primary mt-0.5 shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="surface-card p-6">
            <AllocationDonut total={48234.91} data={[
              { name: "BTC", value: 18000 },
              { name: "ETH", value: 12000 },
              { name: "SOL", value: 8000 },
              { name: "Stables", value: 6000 },
              { name: "Alts", value: 4234.91 },
            ]} />
          </div>
        </div>
      </section>

      {/* Learn / Pricing strip */}
      <section id="pricing" className="container mx-auto px-4 lg:px-8 py-20">
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="text-xs uppercase tracking-widest text-primary font-bold mb-2">Pricing</p>
          <h2 className="font-display text-4xl font-extrabold">Simple, transparent.</h2>
          <p className="text-muted-foreground mt-2">Start free. Upgrade when you're ready.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="surface-card p-8">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Standard</p>
            <p className="font-display text-5xl font-extrabold mt-2">Free</p>
            <p className="text-sm text-muted-foreground mt-1">All the essentials, forever.</p>
            <ul className="mt-6 space-y-2 text-sm">
              {["Wallet & deposits","Investment plans","Live markets","Goals & learning"].map(t => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> {t}</li>
              ))}
            </ul>
            <Button asChild className="w-full mt-6 rounded-xl" variant="outline"><Link to="/auth">Start free</Link></Button>
          </div>
          <div className="surface-card p-8 border-2 border-foreground relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 pill pill-warn"><Star className="h-3 w-3" /> Most popular</span>
            <p className="text-xs uppercase tracking-widest text-foreground font-bold flex items-center gap-1.5"><Crown className="h-3.5 w-3.5 text-premium" /> Premium</p>
            <p className="font-display text-5xl font-extrabold mt-2">$200<span className="text-lg text-muted-foreground font-medium">/lifetime</span></p>
            <p className="text-sm text-muted-foreground mt-1">Pay once. Use forever.</p>
            <ul className="mt-6 space-y-2 text-sm">
              {["Everything in Standard","Spot trading & multi-wallets","KYC fast-track","AI deep-dives","Priority support"].map(t => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> {t}</li>
              ))}
            </ul>
            <Button asChild className="w-full mt-6 rounded-xl bg-foreground text-background hover:bg-foreground/90"><Link to="/auth">Go Premium</Link></Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40">
        <div className="container mx-auto px-4 lg:px-8 py-12 grid md:grid-cols-4 gap-8 text-sm">
          <div>
            <Logo />
            <p className="mt-4 text-xs text-muted-foreground max-w-xs leading-relaxed">
              Bloom is the modern home for your money — invest, trade, and learn with confidence.
            </p>
          </div>
          {[
            { h: "Product", links: ["Dashboard","Markets","Invest","Goals"] },
            { h: "Learn", links: ["Articles","Risk guide","Tax tips","Glossary"] },
            { h: "Company", links: ["About","Security","Press","Contact"] },
          ].map((c) => (
            <div key={c.h}>
              <p className="font-bold mb-3">{c.h}</p>
              <ul className="space-y-2 text-muted-foreground">
                {c.links.map(l => <li key={l}><a href="#" className="hover:text-foreground">{l}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Bloom Finance. Crypto investing involves risk. Not financial advice.
        </div>
      </footer>
    </div>
  );
};

export default Index;
