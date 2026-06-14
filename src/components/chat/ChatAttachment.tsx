import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Download } from "lucide-react";

interface Props {
  url: string; // storage path: {userId}/{filename}
  type: string | null;
  name: string | null;
}

export default function ChatAttachment({ url, type, name }: Props) {
  const [signed, setSigned] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase.storage
      .from("chat-attachments")
      .createSignedUrl(url, 3600)
      .then(({ data }) => {
        if (alive) setSigned(data?.signedUrl || null);
      });
    return () => {
      alive = false;
    };
  }, [url]);

  const isImage = type?.startsWith("image/");
  const isVideo = type?.startsWith("video/");

  if (!signed) {
    return <div className="h-32 w-48 rounded-xl bg-muted animate-pulse" />;
  }

  if (isImage) {
    return (
      <a href={signed} target="_blank" rel="noreferrer" className="block">
        <img src={signed} alt={name || "image"} className="max-h-56 max-w-full rounded-xl object-cover" />
      </a>
    );
  }

  if (isVideo) {
    return <video src={signed} controls className="max-h-64 max-w-full rounded-xl" />;
  }

  return (
    <a
      href={signed}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-xl bg-background/60 px-3 py-2 text-xs hover:bg-background"
    >
      <FileText className="h-4 w-4" />
      <span className="truncate max-w-[160px]">{name || "Attachment"}</span>
      <Download className="h-3.5 w-3.5 opacity-70" />
    </a>
  );
}