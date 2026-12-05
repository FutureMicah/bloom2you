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

interface PrivilegeRow {
  user_id: string;
  can_appoint_super_admin: boolean;
}

interface AccountRow extends ProfileLite {
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isTopLevel: boolean;
}

interface PendingChange {
  account: AccountRow;
  role: "admin" | "super_admin";
  enabled: boolean;
}

const accountLabel = (row: AccountRow) =>
  row.full_name?.trim() || row.bloom_id || `user ${row.id.slice(0, 8)}`;

const roleLabel = (role: PendingChange["role"]) => role === "super_admin" ? "super admin" : "admin";

const AdminRoleManager = () => {
  const [rows, setRows] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [canAppointSuperAdmins, setCanAppointSuperAdmins] = useState(false);
  const { toast } = useToast();
  const { userId: currentUserId } = useIsAdmin();

  const load = useCallback(async () => {
    setLoading(true);
    const [profilesRes, rolesRes, privilegesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, bloom_id, referral_code, account_status")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase.from("user_roles").select("user_id, role"),
      (supabase as any).from("admin_privileges").select("user_id, can_appoint_super_admin"),
    ]);
    setLoading(false);

    if (profilesRes.error) {
      toast({ title: "Could not load accounts", description: profilesRes.error.message, variant: "destructive" });
      return;
    }
    if (rolesRes.error) {
      toast({ title: "Could not load roles", description: rolesRes.error.message, variant: "destructive" });
      return;
    }

    const roleRows = (rolesRes.data || []) as RoleRow[];
    const privilegeRows = (privilegesRes.data || []) as PrivilegeRow[];
    const adminIds = new Set(roleRows.filter((role) => role.role === "admin").map((role) => role.user_id));
    const superAdminIds = new Set(roleRows.filter((role) => role.role === "super_admin").map((role) => role.user_id));
    const topLevelIds = new Set(privilegeRows.filter((privilege) => privilege.can_appoint_super_admin).map((privilege) => privilege.user_id));

    setCanAppointSuperAdmins(
      !privilegesRes.error && Boolean(currentUserId && topLevelIds.has(currentUserId)),
    );
    if (privilegesRes.error) {
      toast({ title: "Super-admin controls unavailable", description: "The appointment permission could not be verified.", variant: "destructive" });
    }

    setRows(((profilesRes.data || []) as ProfileLite[]).map((profile) => ({
      ...profile,
      isAdmin: adminIds.has(profile.id),
      isSuperAdmin: superAdminIds.has(profile.id),
      isTopLevel: topLevelIds.has(profile.id),
    })));
  }, [currentUserId, toast]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      [row.full_name, row.bloom_id, row.referral_code, row.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [rows, search]);

  const adminCount = useMemo(() => rows.filter((row) => row.isAdmin).length, [rows]);
  const superAdminCount = useMemo(() => rows.filter((row) => row.isSuperAdmin).length, [rows]);

  const applyChange = async () => {
    if (!pending) return;
    setSaving(true);
    const change = pending;
    const { error } = await (supabase as any).rpc("admin_set_user_role", {
      _target_user_id: change.account.id,
      _role: change.role,
      _enabled: change.enabled,
    });
    setSaving(false);

    if (error) {
      toast({ title: "Role change failed", description: error.message, variant: "destructive" });
      return;
    }

    toast({
      title: change.enabled ? `${roleLabel(change.role)} appointed` : `${roleLabel(change.role)} access removed`,
      description: accountLabel(change.account),
    });
    setPending(null);
    await load();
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
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Admin Roles
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Admins can appoint admins. Only the designated top-level account can appoint or remove super admins.
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, Bloom ID, referral code..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="glass-panel pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Badge variant="outline" className="glass-panel">{filtered.length} account{filtered.length === 1 ? "" : "s"} shown</Badge>
            <Badge variant="outline" className="glass-panel">{adminCount} admin{adminCount === 1 ? "" : "s"}</Badge>
            <Badge variant="outline" className="glass-panel">{superAdminCount} super admin{superAdminCount === 1 ? "" : "s"}</Badge>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Bloom ID</TableHead>
                  <TableHead>Referral code</TableHead>
                  <TableHead>Current roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading accounts...</TableCell></TableRow>
                )}
                {!loading && filtered.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No accounts match that search.</TableCell></TableRow>
                )}
                {!loading && filtered.map((row) => {
                  const isSelf = row.id === currentUserId;
                  const protectedTopLevel = row.isTopLevel;
                  return (
                    <TableRow key={row.id} className="transition-colors hover:bg-primary/5">
                      <TableCell>
                        <div className="font-medium">{row.full_name?.trim() || "Unnamed user"}</div>
                        <div className="font-mono text-xs text-muted-foreground">{row.id.slice(0, 8)}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{row.bloom_id || "n/a"}</TableCell>
                      <TableCell className="font-mono text-xs">{row.referral_code || "n/a"}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {!row.isAdmin && !row.isSuperAdmin && <Badge variant="outline">user</Badge>}
                          {row.isAdmin && <Badge className="gap-1 bg-primary/15 text-primary"><ShieldCheck className="h-3 w-3" />admin</Badge>}
                          {row.isSuperAdmin && <Badge variant="secondary">super admin</Badge>}
                          {protectedTopLevel && <Badge variant="outline">top-level</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs capitalize">{(row.account_status || "active").replace("_", " ")}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-2">
                          {isSelf ? (
                            <span className="self-center text-xs text-muted-foreground">This is you</span>
                          ) : protectedTopLevel ? (
                            <span className="self-center text-xs text-muted-foreground">Protected</span>
                          ) : (
                            <>
                              {row.isAdmin ? (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={row.isSuperAdmin && !canAppointSuperAdmins}
                                  onClick={() => setPending({ account: row, role: "admin", enabled: false })}
                                >
                                  <ShieldMinus className="mr-1 h-3 w-3" />Revoke admin
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="glass-panel"
                                  onClick={() => setPending({ account: row, role: "admin", enabled: true })}
                                >
                                  <UserCog className="mr-1 h-3 w-3" />Make admin
                                </Button>
                              )}
                              {canAppointSuperAdmins && (
                                row.isSuperAdmin ? (
                                  <Button size="sm" variant="destructive" onClick={() => setPending({ account: row, role: "super_admin", enabled: false })}>
                                    Revoke super admin
                                  </Button>
                                ) : (
                                  <Button size="sm" variant="outline" onClick={() => setPending({ account: row, role: "super_admin", enabled: true })}>
                                    Make super admin
                                  </Button>
                                )
                              )}
                            </>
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

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && !saving && setPending(null)}>
        <DialogContent className="glass-panel max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending?.enabled ? `Appoint ${roleLabel(pending.role)}` : `Revoke ${roleLabel(pending?.role || "admin")} access`}
            </DialogTitle>
            <DialogDescription>
              {pending?.role === "super_admin"
                ? pending.enabled
                  ? `${pending ? accountLabel(pending.account) : "This account"} will receive super-admin access and full admin permissions.`
                  : `${pending ? accountLabel(pending.account) : "This account"} will lose super-admin access but keep regular admin access.`
                : pending?.enabled
                  ? `${pending ? accountLabel(pending.account) : "This account"} will receive full admin access.`
                  : `${pending ? accountLabel(pending.account) : "This account"} will lose admin and super-admin access.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant="outline" className="glass-panel flex-1" disabled={saving} onClick={() => setPending(null)}>Cancel</Button>
            <Button
              onClick={() => void applyChange()}
              disabled={saving}
              variant={pending?.enabled ? "default" : "destructive"}
              className="flex-1"
            >
              {saving && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
              {pending?.enabled ? `Appoint ${roleLabel(pending.role)}` : "Revoke access"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default AdminRoleManager;