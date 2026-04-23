import AppShell from "@/components/bloom/AppShell";
import { Button } from "@/components/ui/button";
import { Crown, CheckCircle2 } from "lucide-react";

const features = [
  "Spot trading & multi-wallets",
  "API key management",
  "KYC fast-track",
  "Advanced charting (TradingView)",
  "AI deep-dives & alerts",
  "Priority 24/7 support",
];

const Premium = () => (
  <AppShell>
    <div className="max-w-3xl mx-auto">
      <div className="surface-dark p-8 md:p-12 text-center relative overflow-hidden">
        <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full bg-premium/30 blur-3xl" />
        <div className="relative">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-gold shadow-gold mb-4">
            <Crown className="h-8 w-8 text-foreground" />
          </div>
          <p className="text-xs uppercase tracking-widest text-premium font-bold">Premium</p>
          <h1 className="font-display text-5xl font-extrabold mt-2">Unlock everything</h1>
          <p className="text-white/80 mt-2">One-time payment. Lifetime access.</p>
          <p className="font-display text-6xl font-extrabold mt-6 num-tabular">$200</p>
          <Button className="mt-6 rounded-xl bg-white text-foreground hover:bg-white/90" size="lg">Upgrade now</Button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3 mt-6">
        {features.map(f => (
          <div key={f} className="surface-card p-4 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold">{f}</span>
          </div>
        ))}
      </div>
    </div>
  </AppShell>
);
export default Premium;
