import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send as SendIcon, Copy, ArrowDownLeft, ArrowUpRight, Clock, CheckCircle, XCircle } from "lucide-react";

interface Transfer {
  id: string;
  sender_id: string;
  recipient_id: string;
  recipient_bloom_id: string;
  amount: number;
  currency: string;
  status: string;
  note: string | null;
  admin_note: string | null;
  created_at: string;
}

export default function Transfer() {
  const { toast } = useToast();
  const [me, setMe] = useState<any>(null);
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<Transfer[]>([]);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    setMe(p);
    const { data: t } = await (supabase as any)
      .from("internal_transfers")
      .select("*")
      .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order("created_at", { ascending: false });
    setHistory((t as Transfer[]) || []);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("my-transfers")
      .on("postgres_changes", { event: "*", schema: "public", table: "internal_transfers" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const submit = async () => {
    if (!me) return;
    const amt = Number(amount);
    const code = recipientId.trim().toUpperCase();
    if (!code.startsWith("BLM-")) return toast({ title: "Invalid Bloom ID", description: "Use the BLM-XXXXXX format.", variant: "destructive" });
    if (!amt || amt <= 0) return toast({ title: "Enter a valid amount", variant: "destructive" });
    if (amt > Number(me.balance || 0)) return toast({ title: "Insufficient balance", variant: "destructive" });

    setBusy(true);
    const { data: recipient } = await supabase.from("profiles").select("id, full_name, bloom_id" as any).eq("bloom_id" as any, code).maybeSingle();
    if (!recipient) { setBusy(false); return toast({ title: "Recipient not found", description: "No Bloom user has that ID.", variant: "destructive" }); }
    if ((recipient as any).id === me.id) { setBusy(false); return toast({ title: "Cannot send to yourself", variant: "destructive" }); }

    const { error } = await (supabase as any).from("internal_transfers").insert({
      sender_id: me.id,
      recipient_id: (recipient as any).id,
      recipient_bloom_id: code,
      amount: amt,
      currency: "USDT",
      note: note.trim() || null,
      status: "pending",
    });
    setBusy(false);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Transfer requested", description: "Pending admin approval." });
    setAmount(""); setNote(""); setRecipientId("");
    load();
  };

  const copyId = () => {
    if (!me?.bloom_id) return;
    navigator.clipboard.writeText(me.bloom_id);
    toast({ title: "Bloom ID copied" });
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <header className="rounded-3xl bg-gradient-hero text-primary-foreground p-6 sm:p-8 shadow-md">
          <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Bloom Transfer</h1>
          <p className="text-sm opacity-80 mb-5">Instantly send funds to any Bloom user using their unique Bloom ID. All transfers require admin approval.</p>
          <div className="rounded-2xl bg-background/15 backdrop-blur p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-70">Your Bloom ID</p>
              <p className="text-xl font-extrabold font-mono">{me?.bloom_id || "—"}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={copyId}><Copy className="w-4 h-4 mr-1" /> Copy</Button>
          </div>
        </header>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle className="text-base">Send to a Bloom user</CardTitle>
            <CardDescription>Available balance: ${Number(me?.balance || 0).toFixed(2)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Recipient Bloom ID</Label>
              <Input value={recipientId} onChange={(e) => setRecipientId(e.target.value)} placeholder="BLM-XXXXXX" className="font-mono uppercase" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount (USDT)</Label>
              <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-1.5">
              <Label>Note (optional)</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What's this for?" />
            </div>
            <Button disabled={busy} onClick={submit} className="w-full">
              <SendIcon className="w-4 h-4 mr-2" /> {busy ? "Submitting…" : "Request Transfer"}
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader><CardTitle className="text-base">History</CardTitle></CardHeader>
          <CardContent>
            {history.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No transfers yet</p>}
            <div className="space-y-2">
              {history.map((t) => {
                const outgoing = t.sender_id === me?.id;
                const Icon = t.status === "approved" ? CheckCircle : t.status === "rejected" ? XCircle : Clock;
                return (
                  <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/40">
                    <div className="flex items-center gap-3">
                      {outgoing ? <ArrowUpRight className="w-5 h-5 text-danger" /> : <ArrowDownLeft className="w-5 h-5 text-success" />}
                      <div>
                        <p className="text-sm font-semibold">{outgoing ? "Sent to" : "Received from"} <span className="font-mono">{t.recipient_bloom_id}</span></p>
                        <p className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString()}</p>
                        {t.admin_note && <p className="text-xs text-muted-foreground italic">{t.admin_note}</p>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold num-tabular">{outgoing ? "-" : "+"}${Number(t.amount).toFixed(2)}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><Icon className="w-3 h-3" />{t.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}