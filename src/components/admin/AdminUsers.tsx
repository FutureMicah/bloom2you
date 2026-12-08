import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Crown, Edit, Search, Mail, Loader2, UserCog, ShieldCheck, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { logBalanceChange, logPremiumStatusChange } from "@/lib/auditLogger";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Badge } from "@/components/ui/badge";
import { useAdminPrivileges } from "@/hooks/useAdminPrivileges";
import UserModerationDialog from "@/components/admin/UserModerationDialog";
import UserDetailDialog from "@/components/admin/UserDetailDialog";

interface Profile {
  id: string;
  full_name: string;
  balance: number;
  is_premium: boolean;
  created_at: string;
  referral_code: string;
  phone?: string | null;
  bloom_id?: string | null;
  kyc_status?: string | null;
  premium_expires?: string | null;
  account_status?: string | null;
}

const AdminUsers = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [editBalance, setEditBalance] = useState("");
  const [showBalanceConfirm, setShowBalanceConfirm] = useState(false);
  const [showPremiumConfirm, setShowPremiumConfirm] = useState(false);
  const [pendingPremiumUser, setPendingPremiumUser] = useState<{ id: string; status: boolean } | null>(null);
  const [premiumBusy, setPremiumBusy] = useState<string | null>(null);
  const [welcomeBusy, setWelcomeBusy] = useState<string | null>(null);
  const [fullEditUser, setFullEditUser] = useState<Profile | null>(null);
  const [fullEditForm, setFullEditForm] = useState<any>({});
  const [fullBusy, setFullBusy] = useState(false);
  const [moderationUser, setModerationUser] = useState<Profile | null>(null);
  const [detailUser, setDetailUser] = useState<Profile | null>(null);
  const { privileges } = useAdminPrivileges();
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
    const ch = supabase
      .channel("admin-users-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, fetchUsers)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBalanceUpdateClick = () => {
    if (!selectedUser) return;

    const newBalance = Number(editBalance);
    
    // Validation
    if (isNaN(newBalance) || newBalance < 0) {
      toast({
        title: "Validation Error",
        description: "Balance must be a positive number",
        variant: "destructive",
      });
      return;
    }

    if (newBalance > 1000000000) {
      toast({
        title: "Validation Error",
        description: "Balance exceeds maximum allowed value",
        variant: "destructive",
      });
      return;
    }

    // Show confirmation for changes over $1000
    const balanceDiff = Math.abs(newBalance - selectedUser.balance);
    if (balanceDiff > 1000) {
      setShowBalanceConfirm(true);
    } else {
      updateUserBalance();
    }
  };

  const updateUserBalance = async () => {
    if (!selectedUser) return;

    const newBalance = Number(editBalance);

    try {
      const oldBalance = selectedUser.balance;

      const { error } = await supabase
        .from("profiles")
        .update({ balance: newBalance })
        .eq("id", selectedUser.id);

      if (error) throw error;

      // DB trigger mirrors profile.balance → wallet_balances.USDT, so the user's
      // Wallet page updates in real-time without any extra client work.

      await logBalanceChange(
        selectedUser.id,
        oldBalance,
        newBalance,
        "Manual admin balance adjustment"
      );

      toast({
        title: "Success",
        description: "User balance updated successfully",
      });

      fetchUsers();
      setSelectedUser(null);
      setEditBalance("");
      setShowBalanceConfirm(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handlePremiumToggleClick = (userId: string, currentStatus: boolean) => {
    setPendingPremiumUser({ id: userId, status: currentStatus });
    setShowPremiumConfirm(true);
  };

  const togglePremium = async () => {
    if (!pendingPremiumUser) return;
    setPremiumBusy(pendingPremiumUser.id);
    try {
      const { id: userId, status: currentStatus } = pendingPremiumUser;
      const newStatus = !currentStatus;

      const { error } = await supabase
        .from("profiles")
        .update({ 
          is_premium: newStatus,
          premium_since: newStatus ? new Date().toISOString() : null,
        })
        .eq("id", userId);

      if (error) throw error;

      await logPremiumStatusChange(userId, currentStatus, newStatus);

      toast({
        title: newStatus ? "Premium granted ✓" : "Premium revoked",
        description: `Premium status ${newStatus ? "granted" : "revoked"}`,
      });

      fetchUsers();
      setShowPremiumConfirm(false);
      setPendingPremiumUser(null);
    } catch (error: any) {
      toast({
        title: "Grant failed",
        description: error.message || "Could not update premium status",
        variant: "destructive",
      });
    } finally {
      setPremiumBusy(null);
    }
  };

  const resendWelcome = async (userId: string, name: string) => {
    setWelcomeBusy(userId);
    const { error } = await (supabase as any).rpc("admin_resend_welcome", { _user_id: userId });
    setWelcomeBusy(null);
    if (error) {
      toast({ title: "Resend failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Welcome sent", description: `Notification delivered to ${name || "user"}.` });
    }
  };

  const openFullEdit = (user: Profile) => {
    setFullEditUser(user);
    setFullEditForm({
      full_name: user.full_name || "",
      phone: user.phone || "",
      bloom_id: user.bloom_id || "",
      kyc_status: user.kyc_status || "pending",
      is_premium: !!user.is_premium,
      balance: Number(user.balance || 0),
      premium_expires: user.premium_expires ? user.premium_expires.slice(0, 10) : "",
    });
  };

  const saveFullEdit = async () => {
    if (!fullEditUser) return;
    setFullBusy(true);
    const payload: any = {
      full_name: fullEditForm.full_name?.trim() || null,
      phone: fullEditForm.phone?.trim() || null,
      bloom_id: fullEditForm.bloom_id?.trim() || null,
      kyc_status: fullEditForm.kyc_status,
      is_premium: !!fullEditForm.is_premium,
      balance: Number(fullEditForm.balance) || 0,
      premium_expires: fullEditForm.premium_expires ? new Date(fullEditForm.premium_expires).toISOString() : null,
    };
    const { error } = await supabase.from("profiles").update(payload).eq("id", fullEditUser.id);
    setFullBusy(false);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    await logBalanceChange(fullEditUser.id, Number(fullEditUser.balance || 0), payload.balance, "Full admin profile edit");
    toast({ title: "Account updated", description: `${payload.full_name || "User"} saved.` });
    setFullEditUser(null);
    fetchUsers();
  };

  const filteredUsers = users.filter(user =>
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.referral_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.bloom_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
            <CardTitle className="text-2xl">User Management</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 glass-panel"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>KYC</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Premium</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user, idx) => (
                  <TableRow
                    key={user.id}
                    className="hover:bg-primary/5 transition-colors animate-fade-in"
                    style={{ animationDelay: `${Math.min(idx, 12) * 40}ms`, animationFillMode: "both" }}
                  >
                    <TableCell className="font-medium">{user.full_name}</TableCell>
                    <TableCell>
                      <Badge className={
                        user.account_status === "banned" ? "bg-destructive/15 text-destructive"
                        : user.account_status === "suspended" ? "bg-yellow-500/15 text-yellow-600"
                        : user.account_status === "pending_deletion" ? "bg-orange-500/15 text-orange-500"
                        : "bg-emerald-500/15 text-emerald-500"
                      }>
                        {(user.account_status || "active").replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {(user.kyc_status || "not_submitted").replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>${Number(user.balance || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      {user.is_premium && <Crown className="w-4 h-4 text-yellow-500" />}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{user.referral_code}</TableCell>
                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`View details for ${user.full_name || "client"}`}
                          title="View client details"
                          onClick={() => setDetailUser(user)}
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="glass-panel"
                              onClick={() => {
                                setSelectedUser(user);
                                setEditBalance(user.balance.toString());
                              }}
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="glass-panel">
                            <DialogHeader>
                              <DialogTitle>Edit User Balance</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>User: {selectedUser?.full_name}</Label>
                              </div>
                              <div>
                                <Label htmlFor="balance">New Balance</Label>
                                <Input
                                  id="balance"
                                  type="number"
                                  step="0.01"
                                  value={editBalance}
                                  onChange={(e) => setEditBalance(e.target.value)}
                                  className="glass-panel"
                                />
                              </div>
              <Button onClick={handleBalanceUpdateClick} className="w-full">
                Update Balance
              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Button
                          size="sm"
                          variant={user.is_premium ? "destructive" : "default"}
                          disabled={premiumBusy === user.id}
                          onClick={() => handlePremiumToggleClick(user.id, user.is_premium)}
                        >
                          {premiumBusy === user.id && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                          {user.is_premium ? "Revoke" : "Grant"} Premium
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={welcomeBusy === user.id}
                          onClick={() => resendWelcome(user.id, user.full_name)}
                          title="Resend welcome notification"
                        >
                          {welcomeBusy === user.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openFullEdit(user)}
                          title="Edit full account"
                        >
                          <UserCog className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setModerationUser(user)}
                          title="Moderate account (suspend, ban, zero balance, delete)"
                        >
                          <ShieldCheck className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!fullEditUser} onOpenChange={(o) => !o && setFullEditUser(null)}>
        <DialogContent className="glass-panel max-w-lg">
          <DialogHeader><DialogTitle>Edit Account · {fullEditUser?.full_name}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label>Full name</Label><Input value={fullEditForm.full_name || ""} onChange={(e) => setFullEditForm((f: any) => ({ ...f, full_name: e.target.value }))} /></div>
            <div><Label>Phone</Label><Input value={fullEditForm.phone || ""} onChange={(e) => setFullEditForm((f: any) => ({ ...f, phone: e.target.value }))} /></div>
            <div><Label>Bloom ID</Label><Input value={fullEditForm.bloom_id || ""} onChange={(e) => setFullEditForm((f: any) => ({ ...f, bloom_id: e.target.value }))} /></div>
            <div><Label>Balance (USD)</Label><Input type="number" step="0.01" value={fullEditForm.balance ?? 0} onChange={(e) => setFullEditForm((f: any) => ({ ...f, balance: e.target.value }))} /></div>
            <div>
              <Label>KYC status</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={fullEditForm.kyc_status || "pending"} onChange={(e) => setFullEditForm((f: any) => ({ ...f, kyc_status: e.target.value }))}>
                <option value="pending">pending</option>
                <option value="approved">approved</option>
                <option value="rejected">rejected</option>
                <option value="not_submitted">not_submitted</option>
              </select>
            </div>
            <div className="col-span-2 flex items-center gap-3 pt-1">
              <input id="prem" type="checkbox" checked={!!fullEditForm.is_premium} onChange={(e) => setFullEditForm((f: any) => ({ ...f, is_premium: e.target.checked }))} />
              <Label htmlFor="prem" className="!m-0">Premium</Label>
              <div className="flex-1"><Label className="text-xs">Premium expires</Label><Input type="date" value={fullEditForm.premium_expires || ""} onChange={(e) => setFullEditForm((f: any) => ({ ...f, premium_expires: e.target.value }))} /></div>
            </div>
          </div>
          <Button onClick={saveFullEdit} disabled={fullBusy} className="w-full mt-2">
            {fullBusy && <Loader2 className="w-3 h-3 mr-2 animate-spin" />}Save changes
          </Button>
        </DialogContent>
      </Dialog>

      <UserDetailDialog
        user={detailUser}
        onOpenChange={(open) => !open && setDetailUser(null)}
        onModerate={(client) => setModerationUser(client)}
      />

      <UserModerationDialog
        user={moderationUser}
        privileges={privileges}
        onOpenChange={(open) => !open && setModerationUser(null)}
        onDone={fetchUsers}
      />
    </motion.div>
  );
};

export default AdminUsers;
