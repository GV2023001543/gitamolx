CREATE TABLE public.marketplace_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX marketplace_chat_messages_created_at_id_idx
  ON public.marketplace_chat_messages (created_at DESC, id DESC);

ALTER TABLE public.marketplace_chat_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.marketplace_chat_messages FROM anon, authenticated;
GRANT SELECT ON public.marketplace_chat_messages TO authenticated;
GRANT INSERT (user_id, display_name, content) ON public.marketplace_chat_messages TO authenticated;
GRANT ALL ON public.marketplace_chat_messages TO service_role;

CREATE POLICY "Signed-in members can read shared chat"
  ON public.marketplace_chat_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Members can send chat messages as themselves"
  ON public.marketplace_chat_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'marketplace_chat_messages'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.marketplace_chat_messages;
  END IF;
END
$$;
