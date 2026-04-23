import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Insight { title: string; body: string; sentiment: string; }
interface AIResp { headline?: string; insights?: Insight[]; actions?: { label: string; cta: string }[]; }

export default function AIInsightCard({ balance, invested, profit }: { balance: number; invested: number; profit: number }) {
  const [data, setData] = useState<AIResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async () => {
    try {
      setLoading(true); setErr(null);
      const { data: res, error } = await supabase.functions.invoke("ai-insights", {
        body: { balance, invested, profit, goals: [], transactions: [] },
      });
      if (error) throw error;
      if ((res as any)?.error) throw new Error((res as any).error);
      setData(res as AIResp);
    } catch (e: any) {
      setErr(e.message || "Could not load AI insights");
    } finally { setLoading(false); }
  };

  useEffect(() => { run(); /* eslint-disable-next-line */ }, []);

  return (
    <div className="surface-dark p-6 relative overflow-hidden">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary-glow/20 blur-3xl" />
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <span className="grid place-items-center h-8 w-8 rounded-xl bg-white/10">
            <Sparkles className="h-4 w-4 text-premium" />
          </span>
          <p className="text-xs uppercase tracking-widest text-white/70 font-bold">Bloom AI Insight</p>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-sm text-white/80">
            <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
          </div>
        )}
        {err && !loading && (
          <div>
            <p className="text-sm text-white/90 mb-3">{err}</p>
            <Button size="sm" variant="secondary" onClick={run}>Retry</Button>
          </div>
        )}
        {!loading && !err && data && (
          <>
            <h3 className="text-xl font-bold leading-snug font-display mb-3">
              {data.headline || "Your portfolio is moving in the right direction."}
            </h3>
            <ul className="space-y-2 mb-4">
              {(data.insights || []).slice(0, 3).map((it, i) => (
                <li key={i} className="text-sm text-white/85 flex gap-2">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                    it.sentiment === "positive" ? "bg-success-glow" :
                    it.sentiment === "warning" ? "bg-warning" : "bg-white/60"
                  }`} />
                  <div>
                    <span className="font-semibold">{it.title}.</span>{" "}
                    <span className="opacity-90">{it.body}</span>
                  </div>
                </li>
              ))}
            </ul>
            <Button size="sm" variant="secondary" className="bg-white/15 text-white hover:bg-white/25 border-0" onClick={run}>
              Refresh insights <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}