import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Send, X, Headphones, Paperclip, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import ChatAttachment from "./ChatAttachment";

interface Msg {
  id: string;
  sender_role: "user" | "admin";
  content: string | null;
  created_at: string;
  read_by_user: boolean;
  attachment_url?: string | null;
  attachment_type?: string | null;
  attachment_name?: string | null;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const unread = messages.filter((m) => m.sender_role === "admin" && !m.read_by_user).length;

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("conversation_user_id", user.id)
        .order("created_at", { ascending: true });
      setMessages((data as Msg[]) || []);
    })();
  }, []);

  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`chat-user-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages", filter: `conversation_user_id=eq.${userId}` },
        (payload) => setMessages((m) => [...m, payload.new as Msg])
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chat_messages", filter: `conversation_user_id=eq.${userId}` },
        (payload) => setMessages((m) => m.map((x) => (x.id === (payload.new as Msg).id ? (payload.new as Msg) : x)))
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, open]);

  useEffect(() => {
    if (!open || !userId) return;
    const unreadIds = messages.filter((m) => m.sender_role === "admin" && !m.read_by_user).map((m) => m.id);
    if (unreadIds.length === 0) return;
    supabase.from("chat_messages").update({ read_by_user: true }).in("id", unreadIds).then(() => {});
  }, [open, messages, userId]);

  const send = async () => {
    if (!text.trim() || !userId || sending) return;
    setSending(true);
    const content = text.trim();
    setText("");
    await supabase.from("chat_messages").insert({
      conversation_user_id: userId,
      sender_id: userId,
      sender_role: "user",
      content,
      read_by_admin: false,
      read_by_user: true,
    });
    setSending(false);
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !userId) return;
    if (file.size > 25 * 1024 * 1024) {
      alert("Max file size is 25MB");
      return;
    }
    setUploading(true);
    const path = `${userId}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
    const { error } = await supabase.storage.from("chat-attachments").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (!error) {
      await supabase.from("chat_messages").insert({
        conversation_user_id: userId,
        sender_id: userId,
        sender_role: "user",
        content: null,
        attachment_url: path,
        attachment_type: file.type,
        attachment_name: file.name,
        read_by_admin: false,
        read_by_user: true,
      });
    } else {
      alert(error.message);
    }
    setUploading(false);
  };

  if (!userId) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open support chat"
        className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-40 grid place-items-center h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-elevated hover:scale-105 transition-transform"
      >
        <MessageCircle className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid place-items-center h-5 min-w-5 px-1 rounded-full bg-danger text-white text-[10px] font-bold border-2 border-background">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-4 right-4 left-4 lg:left-auto lg:bottom-6 lg:right-6 z-50 w-auto lg:w-[380px] h-[70vh] lg:h-[540px] rounded-3xl bg-card border border-border shadow-elevated flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-primary text-primary-foreground flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-primary-foreground/15 grid place-items-center">
                  <Headphones className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="font-bold text-sm">Bloom Support</p>
                  <p className="text-[10px] opacity-80">We typically reply in minutes</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="h-8 w-8 grid place-items-center rounded-full hover:bg-primary-foreground/15">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50">
              {messages.length === 0 && (
                <div className="text-center text-xs text-muted-foreground py-8">
                  👋 Hi! Send us a message and our team will respond shortly.
                </div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                    m.sender_role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted text-foreground rounded-bl-md"
                  }`}>
                    {m.attachment_url && (
                      <div className="mb-1">
                        <ChatAttachment url={m.attachment_url} type={m.attachment_type || null} name={m.attachment_name || null} />
                      </div>
                    )}
                    {m.content && <p className="whitespace-pre-wrap break-words">{m.content}</p>}
                    <p className={`text-[9px] mt-1 opacity-60`}>{formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}</p>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <div className="p-3 border-t border-border bg-card flex items-center gap-2">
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
                placeholder="Type a message…"
                className="flex-1 bg-muted rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={send}
                disabled={!text.trim() || sending}
                className="h-10 w-10 grid place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}