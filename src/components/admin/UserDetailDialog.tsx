import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, Mail, Phone, Fingerprint, MapPin, Users, Crown } from "lucide-react";

interface DetailUser {
  id: string;
  full_name?: string | null;
  bloom_id?: string | null;
}

interface Props {
  user: DetailUser | null;
  onOpenChange: (open: boolean) => void;
  onModerate?: (user: any) => void;
}

interface ClientDetails {
  profile: any;
  contact: any;
  wallets: any[];
  transactions: any[];
  deposits: any[];
  withdrawals: any[];
  swaps: any[];
  transfers: any[];
  kyc: any[];
  totals: any;
}

const fmtUsd = (n: any) => `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleString() : "—");
const statusTone = (s?: string | null) =>
  s === "banned" || s === "rejected" ? "bg-destructive/15 text-destructive"
  : s === "suspended" || s === "pending" ? "bg-yellow-500/15 text-yellow-600"
  : s === "pending_deletion" ? "bg-orange-500/15 text-orange-500"
  : s === "approved" || s === "active" ? "bg-emerald-500/15 text-emerald-500"
  : "bg-muted text-muted-foreground";

const Row = ({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) => (
  <div className="flex items-start gap-2 py-1.5">
    <span className="w-4 mt-0.5 text-muted-foreground">{icon}</span>
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm font-medium break-words">{value ?? "—"}</div>
    </div>
  </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mt-5 mb-2 first:mt-0">{children}</h4>
);

export default function UserDetailDialog({ user, onOpenChange, onModerate }: Props) {
  const [details, setDetails] = useState<ClientDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setDetails(null);
      setError(null);
      return;
    }

    let active = true;
    setDetails(null);
    setError(null);

    const loadDetails = async () => {
      setLoading(true);
      try {
        const { data, error: rpcError } = await (supabase as any)
          .rpc("admin_get_client_details", { _user_id: userId });
        if (!active) return;
        if (rpcError) {
          setError(rpcError.message);
          return;
        }
        setDetails(typeof data === "string" ? JSON.parse(data) : data);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load client details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const refresh = () => { void loadDetails(); };
    void loadDetails();
    const channel = supabase
      .channel(`admin-client-detail-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "wallet_balances", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "kyc_documents", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "deposits", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "withdrawals", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "swaps", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "internal_transfers", filter: `sender_id=eq.${userId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "internal_transfers", filter: `recipient_id=eq.${userId}` }, refresh)
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  if (!user) return null;

  const p = details?.profile || {};
  const c = details?.contact || {};
  const t = details?.totals || {};
  const wallets = details?.wallets || [];
  const profileBalance = Number(p.balance || 0);
  const hasWalletRows = wallets.length > 0;

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold shrink-0">
              {(p.full_name || c.email || "?").charAt(0).toUpperCase()}
            </span>
            <span className="text-base">{p.full_name || user.full_name || "Unnamed client"}</span>
            <Badge className={statusTone(p.account_status)}>{(p.account_status || "active").replace("_", " ")}</Badge>
            {p.is_premium && <Badge className="bg-yellow-500/15 text-yellow-500"><Crown className="w-3 h-3 mr-1" />Premium</Badge>}
            {p.bloom_id && <Badge variant="outline" className="font-mono text-xs">{p.bloom_id}</Badge>}
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading client details…
          </div>
        )}
        {error && <div className="rounded-md bg-destructive/10 text-destructive text-sm p-3">{error}</div>}

        {details && (
          <div>
            {/* Identity */}
            <SectionTitle>Identity & contact</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <Row label="Email" value={c.email || "—"} icon={<Mail className="w-4 h-4" />} />
              <Row label="Phone" value={p.phone || c.phone || "—"} icon={<Phone className="w-4 h-4" />} />
              <Row label="Bloom ID" value={p.bloom_id || "—"} icon={<Fingerprint className="w-4 h-4" />} />
              <Row label="Referral code" value={<span className="font-mono">{p.referral_code || "—"}</span>} icon={<Users className="w-4 h-4" />} />
              <Row label="Signed up" value={fmtDate(c.created_at || p.created_at)} />
              <Row label="Last sign-in" value={fmtDate(c.last_sign_in_at)} />
              <Row label="Last IP" value={<span className="font-mono text-xs">{p.ip_address || "—"}</span>} icon={<MapPin className="w-4 h-4" />} />
              <Row label="Premium expires" value={fmtDate(p.premium_expires)} />
              <Row label="KYC status" value={<Badge className={statusTone(p.kyc_status)}>{(p.kyc_status || "not_submitted").replace(/_/g, " ")}</Badge>} />
              <Row label="Account status note" value={p.status_note || "—"} />
              <Row label="Status last changed" value={fmtDate(p.status_changed_at)} />
            </div>

            <Separator className="my-4" />

            {/* Wallets */}
            <SectionTitle>Wallet balances</SectionTitle>
            {hasWalletRows ? (
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="text-left px-3 py-2">Asset</th>
                      <th className="text-right px-3 py-2">Available</th>
                      <th className="text-right px-3 py-2">Locked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wallets.map((w) => (
                      <tr key={w.id} className="border-t border-border/40">
                        <td className="px-3 py-2 font-medium">{w.asset_symbol}</td>
                        <td className="px-3 py-2 text-right font-mono">{Number(w.available || 0).toFixed(w.asset_symbol === "USDT" ? 2 : 6)}</td>
                        <td className="px-3 py-2 text-right font-mono text-muted-foreground">{Number(w.locked || 0).toFixed(w.asset_symbol === "USDT" ? 2 : 6)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-lg border border-border/50 px-3 py-2 text-sm">
                Balance: <span className="font-semibold font-mono">{fmtUsd(profileBalance)}</span>
                <span className="text-muted-foreground ml-2 text-xs">(no multi-asset wallet rows yet)</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {[
                { label: "Deposits (approved)", value: fmtUsd(t.deposits_approved) },
                { label: "Withdrawals (approved)", value: fmtUsd(t.withdrawals_approved) },
                { label: "Referrals", value: String(t.referrals_count ?? 0) },
                { label: "Referral earnings", value: fmtUsd(t.referral_earnings) },
              ].map((k) => (
                <div key={k.label} className="rounded-lg bg-muted/30 px-3 py-2">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k.label}</div>
                  <div className="text-sm font-semibold font-mono mt-0.5">{k.value}</div>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            {/* KYC */}
            <SectionTitle>KYC documents</SectionTitle>
            {details.kyc?.length ? (
              <div className="space-y-2">
                {details.kyc.map((k: any) => (
                  <div key={k.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm">
                    <span className="capitalize">{(k.doc_type || "document").replace(/_/g, " ")}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{fmtDate(k.submitted_at)}</span>
                      <Badge className={statusTone(k.status)}>{k.status || "pending"}</Badge>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No documents submitted.</p>
            )}

            <Separator className="my-4" />

            {/* Recent activity */}
            <SectionTitle>Recent activity</SectionTitle>
            {(() => {
              type Item = { key: string; title: string; sub: string; amount: string; status?: string; date: string };
              const items: Item[] = [
                ...(details.deposits || []).map((d: any) => ({
                  key: `d-${d.id}`, title: "Deposit", sub: d.currency || "", amount: `+${fmtUsd(d.amount)}`,
                  status: d.status, date: fmtDate(d.created_at),
                })),
                ...(details.withdrawals || []).map((w: any) => ({
                  key: `w-${w.id}`, title: "Withdrawal", sub: w.wallet_address ? `${w.wallet_address.slice(0, 10)}…` : "", amount: `-${fmtUsd(w.amount)}`,
                  status: w.status, date: fmtDate(w.created_at),
                })),
                ...(details.swaps || []).map((s: any) => ({
                  key: `s-${s.id}`, title: `Swap ${s.from_asset} → ${s.to_asset}`, sub: `Rate ${Number(s.to_amount || 0) > 0 && Number(s.from_amount || 0) > 0 ? (Number(s.to_amount) / Number(s.from_amount)).toFixed(4) : "—"}`,
                  amount: `${Number(s.from_amount).toFixed(4)} → ${Number(s.to_amount).toFixed(4)}`, date: fmtDate(s.created_at),
                })),
                ...(details.transfers || []).map((tr: any) => ({
                  key: `t-${tr.id}`, title: `Transfer ${tr.direction}`, sub: `Counterparty ${tr.counterparty_bloom_id || "—"}`,
                  amount: `${tr.direction === "sent" ? "-" : "+"}${fmtUsd(tr.amount)}`, status: tr.status, date: fmtDate(tr.created_at),
                })),
                ...(details.transactions || []).map((tx: any) => ({
                  key: `tx-${tx.id}`, title: (tx.type || "Transaction").replace(/_/g, " "), sub: tx.description || "",
                  amount: `${Number(tx.amount) >= 0 ? "+" : ""}${fmtUsd(tx.amount)}`, date: fmtDate(tx.created_at),
                })),
              ]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, 15);

              if (!items.length) return <p className="text-sm text-muted-foreground">No activity yet.</p>;

              return (
                <div className="space-y-1.5">
                  {items.map((item) => (
                    <div key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-border/50 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium capitalize">{item.title}</div>
                        <div className="text-xs text-muted-foreground truncate">{item.sub} · {item.date}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs">{item.amount}</span>
                        {item.status && <Badge className={`${statusTone(item.status)} text-[10px]`}>{item.status}</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {onModerate && details.profile && (
              <button
                className="mt-5 w-full rounded-md border border-border/60 py-2 text-sm text-muted-foreground hover:text-foreground hover:border-border transition-colors"
                onClick={() => { onModerate(details.profile); onOpenChange(false); }}
              >
                Open moderation panel for this client
              </button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
