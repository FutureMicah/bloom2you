import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Loader2, Search, ShieldCheck, ShieldMinus, UserCog } from "lucide-react";
import { motion } from "framer-motion";

/**
 * Admin appointment panel for the CURRENT live database.
 *
 * Live schema: user_roles(id, user_id, role app_role) where app_role is only
 * ('user' | 'admin'), and the RLS policy "Only admins can modify roles" lets a
 * signed-in admin insert/delete rows. So this panel writes user_roles directly
 * through the normal client, and Postgres decides who is allowed. No RPCs, no
 * new enum values, no migrations needed.
 *
 * Only regular admin is grantable. There is deliberately no super admin here.
 */

interface ProfileLite {
  id: string;
  full_name: string | null;
  bloom_id: string | null;
  referral_code: string | null;
  account_status: string | null;
}

interface RoleRow {
  user_id: string;
  role: string;
}

interface AccountRow extends ProfileLite {
  isAdmin: boolean;
}

interface PendingChange {
  account: AccountRow;
  action: "grant" | "revoke";
}

const adminLabel = (row: AccountRow) =>
  row.full_name?.trim() || row.bloom_id || `user ${row.id.slice(0, 8)}`;

const AdminRoleManager = () => {
  const [rows, setRows] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<PendingChange | null>(null);
  const { toast } = useToast();
  const { userId: currentUserId } = useIsAdmin();

  const load = useCallback(async () => {
    setLoading(true);
    const [profilesRes, rolesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, bloom_id, referral_code, account_status")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    setLoading(false);

    if (profilesRes.error) {
      toast({
        title: "Could not load accounts",
        description: profilesRes.error.message,
        variant: "destructive",
      });
      return;
    }
    if (rolesRes.error) {
      toast({
        title: "Could not load roles",
        description: rolesRes.error.message,
        variant: "destructive",
      });
      return;
    }

    const adminIds = new Set(
      ((rolesRes.data || []) as RoleRow[])
        .filter((r) => r.role === "admin")
        .map((r) => r.user_id)
    );

    setRows(
      ((profilesRes.data || []) as ProfileLite[]).map((p) => ({
        ...p,
        isAdmin: adminIds.has(p.id),
      }))
    );
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.full_name, r.bloom_id, r.referral_code, r.id]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term))
    );
  }, [rows, search]);

  const adminCount = useMemo(() => rows.filter((r) => r.isAdmin).length, [rows]);

  const applyChange = async () => {
    if (!pending) return;
    setSaving(true);
    const { account, action } = pending;

    const { data, error } =
      action === "grant"
        ? await supabase
            .from("user_roles")
            .insert({ user_id: account.id, role: "admin" })
            .select("user_id")
        : await supabase
            .from("user_roles")
            .delete()
            .eq("user_id", account.id)
            .eq("role", "admin")
            .select("user_id");

    setSaving(false);

    if (error) {
      toast({ title: "Role change failed", description: error.message, variant: "destructive" });
      return;
    }
    if (!data || data.length === 0) {
      // RLS silently filters with no error, so an empty result means it did not stick.
      toast({
        title: "Role change blocked",
        description: "The database refused the change. You must be signed in as an admin.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: action === "grant" ? "Admin appointed" : "Admin access removed",
      description: adminLabel(account),
    });
    setPending(null);
    load();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: "transform, opacity" }}
    >
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                Admin Roles
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Appoint a signed-up user as admin, or take admin access away. Admins can open this control
                centre and manage the platform. The database itself checks that you are an admin before any
                change is saved.
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search name, Bloom ID, referral code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 glass-panel"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-muted-foreground">
            <Badge variant="outline" className="glass-panel">
              {filtered.length} account{filtered.length === 1 ? "" : "s"} shown
            </Badge>
            <Badge variant="outline" className="glass-panel">
              {adminCount} admin{adminCount === 1 ? "" : "s"}
            </Badge>
            <span>The app does not send the new admin a notification, tell them directly.</span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Bloom ID</TableHead>
                  <TableHead>Referral code</TableHead>
                  <TableHead>Current role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Loading accounts...
                    </TableCell>
                  </TableRow>
                )}
                {!loading && filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No accounts match that search.
                    </TableCell>
                  </TableRow>
                )}
                {!loading && filtered.map((row) => {
                  const isSelf = row.id === currentUserId;
                  return (
                    <TableRow key={row.id} className="hover:bg-primary/5 transition-colors">
                      <TableCell>
                        <div className="font-medium">{row.full_name?.trim() || "Unnamed user"}</div>
                        <div className="text-xs text-muted-foreground font-mono">{row.id.slice(0, 8)}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{row.bloom_id || "n/a"}</TableCell>
                      <TableCell className="font-mono text-xs">{row.referral_code || "n/a"}</TableCell>
                      <TableCell>
                        {row.isAdmin ? (
                          <Badge className="bg-primary/15 text-primary gap-1">
                            <ShieldCheck className="w-3 h-3" /> admin
                          </Badge>
                        ) : (
                          <Badge variant="outline">user</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs capitalize">
                        {(row.account_status || "active").replace("_", " ")}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2 justify-end">
                          {isSelf ? (
                            <span className="text-xs text-muted-foreground self-center">this is you</span>
                          ) : row.isAdmin ? (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setPending({ account: row, action: "revoke" })}
                            >
                              <ShieldMinus className="w-3 h-3 mr-1" /> Revoke
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="glass-panel"
                              onClick={() => setPending({ account: row, action: "grant" })}
                            >
                              <UserCog className="w-3 h-3 mr-1" /> Make admin
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!pending} onOpenChange={(open) => !open && !saving && setPending(null)}>
        <DialogContent className="glass-panel max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending?.action === "grant" ? "Make admin" : "Revoke admin access"}
            </DialogTitle>
            <DialogDescription>
              {pending?.action === "grant"
                ? `${pending ? adminLabel(pending.account) : ""} will get full access to the admin control centre, including deposits, withdrawals and user management.`
                : `${pending ? adminLabel(pending.account) : ""} will lose access to the admin control centre and go back to a normal account.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              This is saved straight to the database, no publish needed for the change to apply.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 glass-panel" disabled={saving} onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button
                onClick={applyChange}
                disabled={saving}
                variant={pending?.action === "revoke" ? "destructive" : "default"}
                className="flex-1"
              >
                {saving && <Loader2 className="w-3 h-3 mr-2 animate-spin" />}
                {pending?.action === "grant" ? "Appoint admin" : "Revoke access"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default AdminRoleManager;
