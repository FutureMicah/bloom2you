import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";

interface Notif {
  id: string;
  title: string;
  message: string | null;
  type: string | null;
  read: boolean | null;
  created_at: string | null;
}

export default function NotificationsBell() {
  const [items, setItems] = useState<Notif[]>([]);
  const unread = items.filter((n) => !n.read).length;

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15);
    setItems((data as Notif[]) || []);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("notifications-stream")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const markAllRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    load();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative grid place-items-center h-10 w-10 rounded-xl bg-card border border-border hover:bg-accent transition-colors">
          <Bell className="h-4.5 w-4.5 text-foreground" />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 grid place-items-center h-4 min-w-4 px-1 rounded-full bg-danger text-white text-[9px] font-bold">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <p className="font-semibold">Notifications</p>
          <Button variant="ghost" size="sm" onClick={markAllRead} className="h-7 text-xs">Mark all read</Button>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {items.length === 0 && (
            <div className="px-4 py-12 text-center text-sm text-muted-foreground">
              You're all caught up 🌱
            </div>
          )}
          {items.map((n) => (
            <div key={n.id} className={`px-4 py-3 border-b border-border last:border-0 ${!n.read ? "bg-accent/40" : ""}`}>
              <div className="flex items-start gap-2">
                <span className={`mt-1.5 h-2 w-2 rounded-full ${!n.read ? "bg-primary" : "bg-muted-foreground/30"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{n.title}</p>
                  {n.message && <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>}
                  <p className="text-[10px] text-muted-foreground/70 mt-1">
                    {n.created_at && formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}