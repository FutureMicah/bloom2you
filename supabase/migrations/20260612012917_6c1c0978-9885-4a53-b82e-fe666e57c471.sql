
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('user','admin')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  read_by_user BOOLEAN NOT NULL DEFAULT false,
  read_by_admin BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_chat_messages_conversation ON public.chat_messages(conversation_user_id, created_at DESC);
CREATE INDEX idx_chat_messages_unread_user ON public.chat_messages(conversation_user_id) WHERE read_by_user = false;
CREATE INDEX idx_chat_messages_unread_admin ON public.chat_messages(conversation_user_id) WHERE read_by_admin = false;

GRANT SELECT, INSERT, UPDATE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Users see their own conversation; admins see all
CREATE POLICY "Users view own conversation"
  ON public.chat_messages FOR SELECT TO authenticated
  USING (auth.uid() = conversation_user_id OR public.has_role(auth.uid(), 'admin'));

-- Users insert messages into their own conversation as 'user'; admins insert as 'admin' into any conversation
CREATE POLICY "Send messages"
  ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    (sender_id = auth.uid())
    AND (
      (sender_role = 'user' AND conversation_user_id = auth.uid())
      OR (sender_role = 'admin' AND public.has_role(auth.uid(), 'admin'))
    )
  );

-- Allow marking messages as read
CREATE POLICY "Mark read"
  ON public.chat_messages FOR UPDATE TO authenticated
  USING (auth.uid() = conversation_user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = conversation_user_id OR public.has_role(auth.uid(), 'admin'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
