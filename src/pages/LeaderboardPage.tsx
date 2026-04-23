import AppShell from "@/components/bloom/AppShell";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Trophy, Medal } from "lucide-react";
import { fmtUSD, initials } from "@/lib/format";

interface Row { id: string; full_name: string | null; balance: number | null; }

const LeaderboardPage = () => {
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => { supabase.from("profiles").select("id, full_name, balance").order("balance", { ascending: false }).limit(20).then(({ data }) => setRows((data as Row[]) || [])); }, []);
  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">Leaderboard</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">Top investors this season</h1>
      </div>
      <div className="surface-card overflow-hidden">
        <ul className="divide-y divide-border">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center justify-between p-4 hover:bg-muted/30">
              <div className="flex items-center gap-4">
                <div className={`grid h-10 w-10 place-items-center rounded-xl font-bold ${i === 0 ? "bg-gradient-gold" : i < 3 ? "bg-accent text-primary" : "bg-muted text-muted-foreground"}`}>
                  {i < 3 ? <Medal className="h-5 w-5" /> : i + 1}
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-hero text-primary-foreground font-bold text-xs">{initials(r.full_name)}</div>
                <p className="font-semibold">{r.full_name || "Anonymous"}</p>
              </div>
              <p className="font-bold num-tabular">{fmtUSD(Number(r.balance || 0))}</p>
            </li>
          ))}
          {rows.length === 0 && <li className="p-12 text-center text-muted-foreground"><Trophy className="mx-auto h-10 w-10 mb-2" />No data yet.</li>}
        </ul>
      </div>
    </AppShell>
  );
};
export default LeaderboardPage;
