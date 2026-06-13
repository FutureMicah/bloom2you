import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Upload, FileCheck2, Clock, XCircle } from "lucide-react";
import SuccessDialog from "@/components/bloom/SuccessDialog";

const DOC_TYPES = [
  { v: "passport", l: "Passport" },
  { v: "drivers_license", l: "Driver's License" },
  { v: "national_id", l: "National ID" },
  { v: "proof_of_address", l: "Proof of Address" },
];

export default function KYC() {
  const nav = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [docs, setDocs] = useState<any[]>([]);
  const [docType, setDocType] = useState("passport");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: p }, { data: d }] = await Promise.all([
      supabase.from("profiles").select("kyc_status, full_name").eq("id", user.id).maybeSingle(),
      supabase.from("kyc_documents").select("*").eq("user_id", user.id).order("submitted_at", { ascending: false }),
    ]);
    setProfile(p);
    setDocs(d || []);
  };

  useEffect(() => {
    load();
    let channel: any;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      channel = supabase
        .channel("kyc-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "kyc_documents", filter: `user_id=eq.${user.id}` }, load)
        .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${user.id}` }, load)
        .subscribe();
    })();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, []);

  const submit = async () => {
    if (!file) return toast({ title: "Select a file", variant: "destructive" });
    if (file.size > 10 * 1024 * 1024) return toast({ title: "File too large", description: "Max 10MB", variant: "destructive" });
    if (!/(image|pdf)/i.test(file.type)) return toast({ title: "Invalid format", description: "Upload an image or PDF", variant: "destructive" });
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const ext = file.name.split(".").pop();
      const path = `${user.id}/${docType}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("kyc-documents").upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("kyc_documents").insert({
        user_id: user.id, doc_type: docType, file_path: path, status: "pending",
      });
      if (insErr) throw insErr;
      setSuccess(true);
      setFile(null);
      load();
    } catch (e: any) {
      toast({ title: "Submission failed", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const status = profile?.kyc_status || "unverified";
  const statusTone = status === "approved" ? "pill-success" : status === "pending" ? "pill-info" : status === "rejected" ? "pill-danger" : "pill-warn";
  const StatusIcon = status === "approved" ? FileCheck2 : status === "pending" ? Clock : status === "rejected" ? XCircle : ShieldCheck;

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <header className="rounded-3xl bg-card shadow-md p-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-hero text-primary-foreground grid place-items-center">
              <StatusIcon className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Identity verification</h1>
              <p className="text-sm text-muted-foreground">Submit your ID for review. Required for withdrawals & premium.</p>
            </div>
            <span className={`pill ${statusTone} capitalize`}>{status}</span>
          </div>
        </header>

        {status !== "approved" && (
          <section className="rounded-3xl bg-card shadow-md p-6 space-y-4">
            <h2 className="text-base font-bold">Submit a document</h2>
            <div className="grid gap-4">
              <div className="space-y-1.5">
                <Label>Document type</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map((d) => <SelectItem key={d.v} value={d.v}>{d.l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Upload file (JPG, PNG or PDF, max 10MB)</Label>
                <Input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                {file && <p className="text-xs text-muted-foreground">{file.name} · {(file.size / 1024 / 1024).toFixed(2)}MB</p>}
              </div>
              <Button onClick={submit} disabled={submitting || !file} className="w-full sm:w-auto">
                <Upload className="h-4 w-4 mr-2" />{submitting ? "Submitting…" : "Submit for review"}
              </Button>
            </div>
          </section>
        )}

        <section className="rounded-3xl bg-card shadow-md p-6">
          <h2 className="text-base font-bold mb-4">Submission history</h2>
          {docs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No submissions yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {docs.map((d) => (
                <li key={d.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold capitalize truncate">{d.doc_type.replace(/_/g, " ")}</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(d.submitted_at).toLocaleString()}</p>
                  </div>
                  <Badge variant={d.status === "approved" ? "default" : d.status === "rejected" ? "destructive" : "secondary"} className="capitalize">{d.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <SuccessDialog
        open={success}
        onOpenChange={setSuccess}
        title="Submitted for review"
        description="An admin will review your document shortly. You'll see the status update here in real time."
        actionLabel="Back to profile"
        onAction={() => nav("/profile")}
      />
    </AppShell>
  );
}