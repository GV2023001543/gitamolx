ALTER TABLE public.profiles
  ADD COLUMN phone_number text,
  ADD COLUMN roll_number text,
  ADD CONSTRAINT profiles_phone_number_format
    CHECK (phone_number IS NULL OR phone_number ~ '^\+?[1-9][0-9]{6,14}$'),
  ADD CONSTRAINT profiles_roll_number_format
    CHECK (roll_number IS NULL OR char_length(btrim(roll_number)) BETWEEN 1 AND 64);

REVOKE SELECT ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, display_name, avatar_url, updated_at)
  ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.save_marketplace_seller_contact(
  p_phone_number text,
  p_roll_number text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
  user_metadata jsonb := auth.jwt() -> 'user_metadata';
  user_email text := auth.jwt() ->> 'email';
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required';
  END IF;

  IF p_phone_number IS NULL OR p_phone_number !~ '^\+?[1-9][0-9]{6,14}$' THEN
    RAISE EXCEPTION 'Enter a valid phone number';
  END IF;

  IF p_roll_number IS NULL
     OR char_length(btrim(p_roll_number)) NOT BETWEEN 1 AND 64 THEN
    RAISE EXCEPTION 'Enter a valid roll number';
  END IF;

  INSERT INTO public.profiles (id, display_name, avatar_url, phone_number, roll_number)
  VALUES (
    current_user_id,
    left(
      coalesce(
        nullif(btrim(user_metadata ->> 'full_name'), ''),
        nullif(btrim(user_metadata ->> 'name'), ''),
        nullif(split_part(user_email, '@', 1), ''),
        'Campus member'
      ),
      80
    ),
    nullif(coalesce(user_metadata ->> 'avatar_url', user_metadata ->> 'picture'), ''),
    p_phone_number,
    btrim(p_roll_number)
  )
  ON CONFLICT (id) DO UPDATE
  SET phone_number = EXCLUDED.phone_number,
      roll_number = EXCLUDED.roll_number,
      updated_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION public.save_marketplace_seller_contact(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_marketplace_seller_contact(text, text)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.get_marketplace_seller_details(p_listing_id uuid)
RETURNS TABLE (
  seller_id uuid,
  display_name text,
  avatar_url text,
  phone_number text,
  roll_number text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT profile.id, profile.display_name, profile.avatar_url,
         profile.phone_number, profile.roll_number
  FROM public.marketplace_listings AS listing
  JOIN public.profiles AS profile ON profile.id = listing.owner_id
  WHERE listing.id = p_listing_id
    AND auth.uid() IS NOT NULL;
$function$;

REVOKE ALL ON FUNCTION public.get_marketplace_seller_details(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_marketplace_seller_details(uuid)
  TO authenticated;

CREATE TABLE public.marketplace_listing_likes (
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (listing_id, user_id)
);

ALTER TABLE public.marketplace_listing_likes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.marketplace_listing_likes TO authenticated;
GRANT ALL ON public.marketplace_listing_likes TO service_role;

CREATE POLICY "Authenticated members can view listing likes"
  ON public.marketplace_listing_likes
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Members can like listings as themselves"
  ON public.marketplace_listing_likes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can unlike their own likes"
  ON public.marketplace_listing_likes
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DO $publication$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'marketplace_listing_likes'
     ) THEN
    ALTER PUBLICATION supabase_realtime
      ADD TABLE public.marketplace_listing_likes;
  END IF;
END;
$publication$;
