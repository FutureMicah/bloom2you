import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Megaphone, Send, Users, User as UserIcon, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { motion } from "framer-motion";

interface Profile {
  id: string;
  full_name: string | null;
}

interface RecentNotif {
  id: string;
  title: string;
  message: string | null;
  type: string | null;
  created_at: string;
  user_id: string;
  profiles?: { full_name: string | null } | null;
}

const AdminAnnouncements = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<Profile[]>([]);
  const [audience, setAudience] = useState<"all" | "specific">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [sending, setSending] = useState(false);
  const [recent, setRecent] = useState<RecentNotif[]>([]);
  const [editing, setEditing] = useState<RecentNotif | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMessage, setEditMessage] = useState("");
  const [editType, setEditType] = useState("info");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name")
        .order("created_at", { ascending: false });
      setUsers(data || []);
    })();
    loadRecent();
  }, []);

  const loadRecent = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("id, title, message, type, created_at, user_id, profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(20);
    setRecent((data as any) || []);
  };

  const toggleUser = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const send = async () => {
    if (!title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    const recipients = audience === "all"
      ? users.map((u) => u.id)
      : Array.from(selectedIds);

    if (recipients.length === 0) {
      toast({ title: "Select at least one recipient", variant: "destructive" });
      return;
    }

    setSending(true);
    try {
      const rows = recipients.map((uid) => ({
        user_id: uid,
        title: title.trim(),
        message: message.trim() || null,
        type,
      }));
      const { error } = await supabase.from("notifications").insert(rows);
      if (error) throw error;
      toast({
        title: "Announcement sent",
        description: `Delivered to ${recipients.length} ${recipients.length === 1 ? "client" : "clients"}.`,
      });
      setTitle("");
      setMessage("");
      setSelectedIds(new Set());
      loadRecent();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const filtered = users.filter((u) =>
    (u.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (n: RecentNotif) => {
    setEditing(n);
    setEditTitle(n.title);
    setEditMessage(n.message || "");
    setEditType(n.type || "info");
  };

  const saveEdit = async () => {
    if (!editing) return;
    const { error } = await supabase
      .from("notifications")
      .update({ title: editTitle.trim(), message: editMessage.trim() || null, type: editType })
      .eq("id", editing.id);
    if (error) return toast({ title: "Update failed", description: error.message, variant: "destructive" });
    toast({ title: "Announcement updated" });
    setEditing(null);
    loadRecent();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this announcement? The recipient will no longer see it.")) return;
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) return toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    toast({ title: "Announcement deleted" });
    loadRecent();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid lg:grid-cols-3 gap-6">
      <Card className="glass-panel border-0 lg:col-span-2">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-primary" />
            <CardTitle className="text-2xl">Send Announcement</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Audience</Label>
              <Select value={audience} onValueChange={(v: any) => setAudience(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <div className="flex items-center gap-2"><Users className="w-4 h-4" /> All clients ({users.length})</div>
                  </SelectItem>
                  <SelectItem value="specific">
                    <div className="flex items-center gap-2"><UserIcon className="w-4 h-4" /> Specific clients</div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="alert">Alert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {audience === "specific" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Recipients ({selectedIds.size} selected)</Label>
                <Input
                  placeholder="Search clients..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="max-w-xs h-8"
                />
              </div>
              <ScrollArea className="h-48 rounded-lg border border-border/50 p-2">
                {filtered.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-6">No clients found</p>
                )}
                <div className="space-y-1">
                  {filtered.map((u) => (
                    <label
                      key={u.id}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedIds.has(u.id)}
                        onCheckedChange={() => toggleUser(u.id)}
                      />
                      <span className="text-sm font-medium">{u.full_name || "Unnamed"}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          <div>
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled maintenance tonight"
            />
          </div>

          <div>
            <Label>Message</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              placeholder="Write the full announcement here..."
            />
          </div>

          <Button onClick={send} disabled={sending} className="w-full">
            <Send className="w-4 h-4 mr-2" />
            {sending ? "Sending..." : `Send to ${audience === "all" ? `all ${users.length}` : selectedIds.size} clients`}
          </Button>
        </CardContent>
      </Card>

      <Card className="glass-panel border-0">
        <CardHeader>
          <CardTitle className="text-lg">Recent Announcements</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[520px]">
            {recent.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No announcements yet</p>
            )}
            <div className="space-y-3">
              {recent.map((r) => (
                <div key={r.id} className="p-3 rounded-lg border border-border/40 bg-card/30">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-semibold text-sm">{r.title}</p>
                    <Badge variant="secondary" className="text-[10px]">{r.type}</Badge>
                  </div>
                  {r.message && <p className="text-xs text-muted-foreground mb-2">{r.message}</p>}
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>→ {r.profiles?.full_name || "Unknown"}</span>
                    <span>{new Date(r.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex gap-1 mt-2">
                    <Button size="sm" variant="outline" className="h-7 text-xs flex-1" onClick={() => openEdit(r)}>
                      <Pencil className="w-3 h-3 mr-1" /> Edit
                    </Button>
                    <Button size="sm" variant="destructive" className="h-7 text-xs flex-1" onClick={() => remove(r.id)}>
                      <Trash2 className="w-3 h-3 mr-1" /> Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Announcement</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Title</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </div>
            <div>
              <Label>Message</Label>
              <Textarea value={editMessage} onChange={(e) => setEditMessage(e.target.value)} rows={5} />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={editType} onValueChange={setEditType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="alert">Alert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveEdit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default AdminAnnouncements;