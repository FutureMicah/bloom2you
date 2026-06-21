import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Lock } from "lucide-react";

interface Props {
  feature: string;
  children: React.ReactNode;
}

export default function PremiumGate({ feature, children }: Props) {
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const refresh = async () => {
        const { data } = await supabase
          .from("profiles")
          .select("is_premium")
          .eq("id", user.id)
          .maybeSingle();
        setIsPremium(!!data?.is_premium);
        setLoading(false);
      };
      await refresh();
      const ch = supabase
        .channel(`premium-gate-${user.id}`)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` }, refresh)
        .subscribe();
      unsub = () => { supabase.removeChannel(ch); };
    })();
    return () => { unsub?.(); };
  }, []);

  if (loading) {
    return <div className="py-20 text-center text-muted-foreground">Loading…</div>;
  }

  if (isPremium) return <>{children}</>;

  return (
    <div className="max-w-2xl mx-auto py-12">
      <Card className="glass-panel border-primary/30">
        <CardContent className="p-10 text-center space-y-5">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">{feature} is a Premium feature</h2>
            <p className="text-muted-foreground text-sm">
              An administrator must grant you Premium access before you can use {feature.toLowerCase()}.
              Once approved, this page unlocks automatically — no refresh needed.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Link to="/profile">
              <Button variant="outline"><Crown className="w-4 h-4 mr-2" /> Request access</Button>
            </Link>
            <Link to="/wallet">
              <Button variant="secondary">Back to wallet</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}