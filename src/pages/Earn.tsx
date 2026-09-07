import { useState, lazy, Suspense } from "react";

const TokenScene = lazy(() => import("@/components/three/TokenScene"));
import AppShell from "@/components/bloom/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Sprout, Lock, Zap, TrendingUp } from "lucide-react";
import { fmtNum } from "@/lib/format";

type Product = {
  asset: string;
  apy: number;
  term: string;
  lockable: boolean;
  min: number;
  type: "flexible" | "locked";
};

const PRODUCTS: Product[] = [
  { asset: "USDT", apy: 8.5, term: "Flexible", lockable: false, min: 10, type: "flexible" },
  { asset: "USDT", apy: 14.2, term: "30 days", lockable: true, min: 100, type: "locked" },
  { asset: "USDT", apy: 18.5, term: "90 days", lockable: true, min: 100, type: "locked" },
  { asset: "BTC", apy: 3.2, term: "Flexible", lockable: false, min: 0.001, type: "flexible" },
  { asset: "BTC", apy: 6.8, term: "60 days", lockable: true, min: 0.005, type: "locked" },
  { asset: "ETH", apy: 4.5, term: "Flexible", lockable: false, min: 0.01, type: "flexible" },
  { asset: "ETH", apy: 9.4, term: "90 days", lockable: true, min: 0.05, type: "locked" },
];

export default function Earn() {
  const [active, setActive] = useState<Product | null>(null);
  const [amount, setAmount] = useState("");
  const { toast } = useToast();

  const subscribe = () => {
    if (!active) return;
    const n = parseFloat(amount);
    if (!n || n < active.min) {
      toast({ title: "Amount too low", description: `Minimum ${active.min} ${active.asset}`, variant: "destructive" });
      return;
    }
    toast({ title: "Subscribed!", description: `${n} ${active.asset} earning ${active.apy}% APY` });
    setActive(null);
    setAmount("");
  };

  return (
    <AppShell>

      <div className="space-y-6">
        <header className="relative overflow-hidden rounded-3xl bg-gradient-hero text-primary-foreground p-6 sm:p-8 shadow-md">
          <Suspense fallback={null}>
            <TokenScene className="absolute -right-8 -top-10 h-44 w-44 sm:h-56 sm:w-56 opacity-80 animate-float-3d" />
          </Suspense>
          <div className="relative flex items-center gap-3 mb-3">
            <span className="h-10 w-10 grid place-items-center rounded-full bg-background/15"><Sprout className="h-5 w-5" /></span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Earn</h1>
          </div>
          <p className="text-sm sm:text-base text-primary-foreground/80 max-w-md">
            Grow your crypto with flexible or locked savings. Withdraw flexible products anytime.
          </p>
          <div className="grid grid-cols-3 gap-4 mt-6 max-w-md">
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Best APY</p><p className="text-xl font-extrabold num-tabular">18.5%</p></div>
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Products</p><p className="text-xl font-extrabold num-tabular">{PRODUCTS.length}</p></div>
            <div><p className="text-[10px] uppercase tracking-widest opacity-70">Assets</p><p className="text-xl font-extrabold num-tabular">3</p></div>
          </div>
        </header>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-3">Available Products</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PRODUCTS.map((p, i) => (
              <div key={i} className="rounded-2xl bg-card shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold">{p.asset}</span>
                  <span className={`pill ${p.type === "flexible" ? "pill-info" : "pill-warn"}`}>
                    {p.type === "flexible" ? <Zap className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    {p.term}
                  </span>
                </div>
                <p className="text-3xl font-extrabold num-tabular text-success flex items-center gap-1">
                  {p.apy}%<span className="text-xs font-semibold text-muted-foreground">APY</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">Min {fmtNum(p.min)} {p.asset}</p>
                <Button className="w-full mt-4" onClick={() => setActive(p)}>Subscribe</Button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Subscribe to {active?.asset} · {active?.term}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl bg-muted p-4">
              <p className="text-xs text-muted-foreground">Estimated APY</p>
              <p className="text-2xl font-extrabold text-success num-tabular">{active?.apy}%</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Amount</label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Min ${active?.min} ${active?.asset}`} />
            </div>
            <Button className="w-full" onClick={subscribe}>
              <TrendingUp className="h-4 w-4 mr-2" /> Confirm subscription
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </AppShell>
  );
}