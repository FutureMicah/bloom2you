import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Send, MessageSquare, Search, Paperclip, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import ChatAttachment from "@/components/chat/ChatAttachment";

interface Msg {
  id: string;
  conversation_user_id: string;
  sender_id: string;
  sender_role: "user" | "admin";
  content: string | null;
  created_at: string;
  read_by_admin: boolean;
  read_by_user: boolean;
  attachment_url?: string | null;
  attachment_type?: string | null;
  attachment_name?: string | null;
}

interface Profile { id: string; full_name: string | null; }

export default function AdminLiveChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [adminId, setAdminId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setAdminId(user?.id || null);
      const { data } = await supabase.from("chat_messages").select("*").order("created_at", { ascending: true });
      setMessages((data as Msg[]) || []);
    })();
  }, []);

  useEffect(() => {
    const ch = supabase
      .channel("admin-chat-all")
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, (payload) => {
        if (payload.eventType === "INSERT") setMessages((m) => [...m, payload.new as Msg]);
        if (payload.eventType === "UPDATE") setMessages((m) => m.map((x) => x.id === (payload.new as Msg).id ? payload.new as Msg : x));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const conversations = useMemo(() => {
    const map = new Map<string, { userId: string; last: Msg; unread: number }>();
    for (const m of messages) {
      const cur = map.get(m.conversation_user_id);
      const unreadInc = m.sender_role === "user" && !m.read_by_admin ? 1 : 0;
      if (!cur || new Date(m.created_at) > new Date(cur.last.created_at)) {
        map.set(m.conversation_user_id, { userId: m.conversation_user_id, last: m, unread: (cur?.unread || 0) + unreadInc });
      } else {
        cur.unread += unreadInc;
      }
    }
    return Array.from(map.values()).sort((a, b) => +new Date(b.last.created_at) - +new Date(a.last.created_at));
  }, [messages]);

  // Fetch profiles for conversation users
  useEffect(() => {
    const missing = conversations.map((c) => c.userId).filter((id) => !profiles[id]);
    if (missing.length === 0) return;
    supabase.from("profiles").select("id, full_name").in("id", missing).then(({ data }) => {
      if (!data) return;
      setProfiles((p) => ({ ...p, ...Object.fromEntries(data.map((d: any) => [d.id, d])) }));
    });
  }, [conversations, profiles]);

  const thread = useMemo(
    () => messages.filter((m) => m.conversation_user_id === selected),
    [messages, selected]
  );

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [thread]);

  // Mark thread read when opened
  useEffect(() => {
    if (!selected) return;
    const ids = thread.filter((m) => m.sender_role === "user" && !m.read_by_admin).map((m) => m.id);
    if (ids.length) supabase.from("chat_messages").update({ read_by_admin: true }).in("id", ids).then(() => {});
  }, [selected, thread]);

  const send = async () => {
    if (!text.trim() || !selected || !adminId) return;
    const content = text.trim();
    setText("");
    await supabase.from("chat_messages").insert({
      conversation_user_id: selected,
      sender_id: adminId,
      sender_role: "admin",
      content,
      read_by_admin: true,
      read_by_user: false,
    });
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selected || !adminId) return;
    if (file.size > 25 * 1024 * 1024) {
      alert("Max file size is 25MB");
      return;
    }
    setUploading(true);
    const path = `${selected}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
    const { error } = await supabase.storage.from("chat-attachments").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (!error) {
      await supabase.from("chat_messages").insert({
        conversation_user_id: selected,
        sender_id: adminId,
        sender_role: "admin",
        content: null,
        attachment_url: path,
        attachment_type: file.type,
        attachment_name: file.name,
        read_by_admin: true,
        read_by_user: false,
      });
    } else {
      alert(error.message);
    }
    setUploading(false);
  };

  const filtered = conversations.filter((c) => {
    if (!q) return true;
    const name = profiles[c.userId]?.full_name?.toLowerCase() || "";
    return name.includes(q.toLowerCase()) || c.userId.includes(q);
  });

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-4 h-[70vh] rounded-2xl border border-border bg-card overflow-hidden">
      <aside className="border-r border-border flex flex-col min-h-0">
        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search users…"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-muted text-sm outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">No conversations yet.</div>
          )}
          {filtered.map((c) => (
            <button
              key={c.userId}
              onClick={() => setSelected(c.userId)}
              className={`w-full text-left px-3 py-3 border-b border-border/50 hover:bg-muted/50 transition ${selected === c.userId ? "bg-muted" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm truncate">{profiles[c.userId]?.full_name || c.userId.slice(0, 8)}</p>
                {c.unread > 0 && (
                  <span className="grid place-items-center h-5 min-w-5 px-1 rounded-full bg-danger text-white text-[10px] font-bold">
                    {c.unread}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {c.last.sender_role === "admin" ? "You: " : ""}
                {c.last.content || (c.last.attachment_type?.startsWith("image/") ? "📷 Photo" : c.last.attachment_type?.startsWith("video/") ? "🎬 Video" : c.last.attachment_url ? "📎 Attachment" : "")}
              </p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                {formatDistanceToNow(new Date(c.last.created_at), { addSuffix: true })}
              </p>
            </button>
          ))}
        </div>
      </aside>
      <section className="flex flex-col min-h-0">
        {!selected ? (
          <div className="flex-1 grid place-items-center text-center text-muted-foreground p-8">
            <div>
              <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm">Select a conversation to start chatting</p>
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 border-b border-border">
              <p className="font-bold text-sm">{profiles[selected]?.full_name || selected.slice(0, 8)}</p>
              <p className="text-[10px] text-muted-foreground font-mono">{selected}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-background/30">
              {thread.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === "admin" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[70%] rounded-2xl px-3.5 py-2 text-sm ${
                    m.sender_role === "admin"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted text-foreground rounded-bl-md"
                  }`}>
                    {m.attachment_url && (
                      <div className="mb-1">
                        <ChatAttachment url={m.attachment_url} type={m.attachment_type || null} name={m.attachment_name || null} />
                      </div>
                    )}
                    {m.content && <p className="whitespace-pre-wrap break-words">{m.content}</p>}
                    <p className="text-[9px] mt-1 opacity-60">{formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}</p>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <div className="p-3 border-t border-border flex items-center gap-2">
              <input ref={fileRef} type="file" accept="image/*,video/*,application/pdf" className="hidden" onChange={onUpload} />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="h-10 w-10 grid place-items-center rounded-full bg-muted hover:bg-accent disabled:opacity-40"
                aria-label="Attach"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
              </button>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
                placeholder="Type a reply…"
                className="flex-1 bg-muted rounded-full px-4 py-2.5 text-sm outline-none"
              />
              <button onClick={send} disabled={!text.trim()} className="h-10 w-10 grid place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}