import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Crown, Loader2, Search, ShieldCheck, UserCog, UserMinus } from "lucide-react";
import { motion } from "framer-motion";

interface RoleAssignment {
  user_id: string;
  email: string;
  full_name: string | null;
  bloom_id: string | null;
  referral_code: string | null;
  account_status: string;
  roles: string[];
  created_at: string;
}

type GrantableRole = "admin" | "super_admin" | "user";

interface PendingChange {
  user: RoleAssignment;
  role: GrantableRole;
  note: string;
}

const roleLabel = (role: GrantableRole) =>
  role === "super_admin" ? "Super admin" : role === "admin" ? "Admin" : "Remove admin access";

const AdminRoleManager = () => {
  const [rows, setRows] = useState<RoleAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const { toast } = useToast();

  const load = useCallback(async (term: string) => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_list_role_assignments", {
      _search: term.trim() || null,
      _limit: 200,
    });
    setLoading(false);
    if (error) {
      toast({ title: "Could not load roles", description: error.message, variant: "destructive" });
      return;
    }
    setRows((data || []) as RoleAssignment[]);
  }, [toast]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
    load("");
  }, [load]);

  // debounce the server-side search
  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  const superAdminCount = useMemo(
    () => rows.filter((r) => r.roles.includes("super_admin")).length,
    [rows]
  );

  const applyChange = async () => {
    if (!pending) return;
    setSaving(true);
    const { error } = await supabase.rpc("admin_set_user_role", {
      _user_id: pending.user.user_id,
      _role: pending.role,
      _note: pending.note.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Role change failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title:
        pending.role === "user"
          ? "Admin access removed"
          : pending.role === "super_admin"
            ? "Super admin appointed"
            : "Admin appointed",
      description: `${pending.user.full_name || pending.user.email} · ${roleLabel(pending.role).toLowerCase()}`,
    });
    setPending(null);
    load(search);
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
                Appoint any signed-up user as admin or super admin. Every change is audit logged and the
                user is notified. You cannot change your own role, and the last super admin cannot be removed.
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search name, email, Bloom ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 glass-panel"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-muted-foreground">
            <Badge variant="outline" className="glass-panel">{rows.length} accounts shown</Badge>
            <Badge variant="outline" className="glass-panel">{superAdminCount} super admin{superAdminCount === 1 ? "" : "s"}</Badge>
            <span>Only super admins can grant or revoke admin access.</span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Bloom ID</TableHead>
                  <TableHead>Current role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Loading accounts...
                    </TableCell>
                  </TableRow>
                )}
                {!loading && rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No accounts match that search.
                    </TableCell>
                  </TableRow>
                )}
                {!loading && rows.map((row) => {
                  const isSuper = row.roles.includes("super_admin");
                  const isAdmin = row.roles.includes("admin");
                  const isSelf = row.user_id === currentUserId;
                  const lastSuper = isSuper && superAdminCount <= 1;
                  return (
                    <TableRow key={row.user_id} className="hover:bg-primary/5 transition-colors">
                      <TableCell>
                        <div className="font-medium">{row.full_name || "Unnamed user"}</div>
                        <div className="text-xs text-muted-foreground">{row.email}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{row.bloom_id || "n/a"}</TableCell>
                      <TableCell>
                        {isSuper ? (
                          <Badge className="bg-amber-500/15 text-amber-500 gap-1">
                            <Crown className="w-3 h-3" /> super admin
                          </Badge>
                        ) : isAdmin ? (
                          <Badge className="bg-primary/15 text-primary gap-1">
                            <ShieldCheck className="w-3 h-3" /> admin
                          </Badge>
                        ) : (
                          <Badge variant="outline">user</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs capitalize">{(row.account_status || "active").replace("_", " ")}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2 justify-end">
                          {isSelf ? (
                            <span className="text-xs text-muted-foreground self-center">this is you</span>
                          ) : (
                            <>
                              {!isAdmin && !isSuper && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="glass-panel"
                                  onClick={() => setPending({ user: row, role: "admin", note: "" })}
                                >
                                  <UserCog className="w-3 h-3 mr-1" /> Make admin
                                </Button>
                              )}
                              {!isSuper && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="glass-panel"
                                  onClick={() => setPending({ user: row, role: "super_admin", note: "" })}
                                >
                                  <Crown className="w-3 h-3 mr-1" /> Make super admin
                                </Button>
                              )}
                              {(isAdmin || isSuper) && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={lastSuper}
                                  title={lastSuper ? "Cannot remove the last super admin" : "Revoke admin access"}
                                  onClick={() => setPending({ user: row, role: "user", note: "" })}
                                >
                                  <UserMinus className="w-3 h-3 mr-1" /> Revoke
                                </Button>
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

      <Dialog open={!!pending} onOpenChange={(open) => !open && !saving && setPending(null)}>
        <DialogContent className="glass-panel max-w-md">
          <DialogHeader>
            <DialogTitle>{pending ? roleLabel(pending.role) : "Role change"}</DialogTitle>
            <DialogDescription>
              {pending?.user.full_name || pending?.user.email} will be{" "}
              {pending?.role === "user"
                ? "returned to a normal user account."
                : pending?.role === "super_admin"
                  ? "given full control, including the ability to appoint other admins."
                  : "given access to the admin control center."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="role-note">Reason (optional, saved to the audit log)</Label>
              <Input
                id="role-note"
                value={pending?.note || ""}
                placeholder="e.g. trusted operator for payouts"
                onChange={(e) => setPending((p) => (p ? { ...p, note: e.target.value } : p))}
                className="glass-panel mt-1"
              />
            </div>
            <Button onClick={applyChange} disabled={saving} className="w-full">
              {saving && <Loader2 className="w-3 h-3 mr-2 animate-spin" />}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default AdminRoleManager;
