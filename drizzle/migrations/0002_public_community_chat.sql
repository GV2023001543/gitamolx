-- Upgrade the existing shared room without discarding its messages.
ALTER TABLE public.marketplace_chat_messages RENAME TO community_messages;
ALTER TABLE public.community_messages RENAME COLUMN user_id TO sender_id;
ALTER TABLE public.community_messages RENAME COLUMN content TO message;
ALTER INDEX public.marketplace_chat_messages_created_at_id_idx
  RENAME TO community_messages_created_at_id_idx;

ALTER TABLE public.community_messages
  ADD COLUMN image_url text,
  ADD COLUMN reactions jsonb NOT NULL DEFAULT '{}'::jsonb,
  ALTER COLUMN message SET DEFAULT '';

ALTER TABLE public.community_messages
  DROP CONSTRAINT IF EXISTS marketplace_chat_messages_content_check,
  ADD CONSTRAINT community_messages_message_check
    CHECK (
      char_length(btrim(message)) <= 1000
      AND (char_length(btrim(message)) > 0 OR image_url IS NOT NULL)
    ),
  ADD CONSTRAINT community_messages_image_path_check
    CHECK (image_url IS NULL OR image_url LIKE sender_id::text || '/%');

ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Signed-in members can read shared chat"
  ON public.community_messages;
DROP POLICY IF EXISTS "Members can send chat messages as themselves"
  ON public.community_messages;

CREATE POLICY "Signed-in members can read shared chat"
  ON public.community_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Members can send chat messages as themselves"
  ON public.community_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

REVOKE ALL PRIVILEGES ON public.community_messages FROM anon, authenticated;
REVOKE INSERT (sender_id, display_name, message, image_url)
  ON public.community_messages FROM authenticated;
REVOKE UPDATE (reactions) ON public.community_messages FROM authenticated;
GRANT SELECT ON public.community_messages TO authenticated;
GRANT INSERT (sender_id, display_name, message, image_url)
  ON public.community_messages TO authenticated;
GRANT ALL ON public.community_messages TO service_role;

-- This project has no profiles table; create the minimal public profile data
-- needed by the room and seed existing users from their Auth metadata.
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  avatar_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.profiles (id, display_name, avatar_url)
SELECT
  users.id,
  left(
    coalesce(
      nullif(btrim(users.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(users.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(users.email, '@', 1), ''),
      'Campus member'
    ),
    80
  ),
  nullif(
    coalesce(
      users.raw_user_meta_data ->> 'avatar_url',
      users.raw_user_meta_data ->> 'picture'
    ),
    ''
  )
FROM auth.users AS users
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated members can read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Members can create their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Members can update their own profile" ON public.profiles;

CREATE POLICY "Authenticated members can read profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Members can create their own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Members can update their own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

REVOKE ALL PRIVILEGES ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (id, display_name, avatar_url) ON public.profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'community-chat-images',
  'community-chat-images',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "Authenticated members can view community chat images"
  ON storage.objects;
DROP POLICY IF EXISTS "Members can upload their own community chat images"
  ON storage.objects;
DROP POLICY IF EXISTS "Members can update their own community chat images"
  ON storage.objects;
DROP POLICY IF EXISTS "Members can delete their own community chat images"
  ON storage.objects;

CREATE POLICY "Authenticated members can view community chat images"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'community-chat-images');

CREATE POLICY "Members can upload their own community chat images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'community-chat-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Members can update their own community chat images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'community-chat-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'community-chat-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Members can delete their own community chat images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'community-chat-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE OR REPLACE FUNCTION public.toggle_community_message_reaction(
  p_message_id uuid,
  p_emoji text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  updated_reactions jsonb;
  current_user_id text := auth.uid()::text;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to react';
  END IF;

  IF p_emoji IS NULL OR p_emoji NOT IN ('👍', '❤️', '😂', '🔥', '🎉') THEN
    RAISE EXCEPTION 'Unsupported reaction';
  END IF;

  UPDATE public.community_messages AS chat_message
  SET reactions = CASE
    WHEN coalesce(chat_message.reactions -> p_emoji, '[]'::jsonb)
      @> jsonb_build_array(current_user_id)
    THEN jsonb_set(
      chat_message.reactions,
      ARRAY[p_emoji],
      coalesce(chat_message.reactions -> p_emoji, '[]'::jsonb) - current_user_id,
      true
    )
    ELSE jsonb_set(
      chat_message.reactions,
      ARRAY[p_emoji],
      coalesce(chat_message.reactions -> p_emoji, '[]'::jsonb)
        || jsonb_build_array(current_user_id),
      true
    )
  END
  WHERE chat_message.id = p_message_id
  RETURNING chat_message.reactions INTO updated_reactions;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  RETURN updated_reactions;
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_community_message_reaction(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_community_message_reaction(uuid, text) TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'community_messages'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
  END IF;
END
$$;
