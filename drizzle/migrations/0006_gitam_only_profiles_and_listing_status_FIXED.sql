-- 0006 (FIXED) — GITAM-only registration, verified seller profiles, listing status.
--
-- This is the original 0006 with two pre-deploy fixes (see FIX notes below).
-- Run THIS file instead of the original 0006. Do not run both: the original
-- would fail on a live DB with any non-GITAM profile; this version is safe
-- whether or not such profiles exist, and is otherwise identical.
--
-- APPLY IN: Supabase Dashboard → SQL Editor → New query → paste & Run.
-- (Or: supabase db push / drizzle-kit push if you use the CLI.)
-- This migration is idempotent where marked and preserves all existing data:
--   * no existing listing or account is deleted;
--   * existing listings get seller_id = owner_id and status = 'available';
--   * existing profiles keep their data; invalid legacy phone numbers are
--     normalised to a 10-digit Indian number or set to NULL (never invented).
--
-- EXISTING NON-GITAM ACCOUNTS (grandfathering decision):
--   Existing accounts keep working for sign-in and browsing, and their
--   existing listings stay visible. They CANNOT create new listings until
--   they have a complete GITAM profile, and upsert_my_profile() below
--   rejects non-GITAM auth emails, so a non-GITAM account cannot complete
--   a profile. Those users need a new @student.gitam.edu / @gitam.in
--   account. This is deliberate: silently deleting accounts or rewriting
--   their email would be worse than blocking new listings.
--
-- BACKEND ENFORCEMENT (frontend checks alone are never trusted):
--   1. upsert_my_profile() reads the email from auth.jwt(), validates the
--      GITAM domain, the Indian phone and the roll number server-side.
--   2. get_marketplace_seller_details() now also returns the seller email.
--   3. update_listing_status() lets only the listing owner change status.
--   4. A trigger forces marketplace_listings.seller_id = owner_id, so a
--      client can never reassign a listing to another seller.
--   5. Optional extra layer: supabase/functions/validate-gitam-email is an
--      Auth "Before User Created" hook. Deploy it and wire it in
--      Dashboard → Authentication → Hooks to reject non-GITAM signups
--      before the auth user is even created. The profile gate above still
--      applies even if the hook is not wired, so listings stay protected.

-- ---------------------------------------------------------------- profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Backfill from existing data / auth.users (email is the auth email, the
-- only trustworthy source — never a client-supplied value).
-- FIX vs the original 0006: only GITAM emails are backfilled. A non-GITAM
-- email is left NULL here, because the GITAM-only CHECK added below would
-- otherwise fail on any pre-existing non-GITAM profile and abort the whole
-- migration — contradicting the grandfathering promise in the guide.
-- Grandfathered accounts keep working with email NULL; upsert_my_profile()
-- still rejects them if they try to complete a GITAM profile.
UPDATE public.profiles AS p
SET full_name = COALESCE(NULLIF(btrim(p.full_name), ''), p.display_name),
    email = CASE
      WHEN lower(u.email) ~* '^[A-Za-z0-9._%+-]+@(student\.gitam\.edu|gitam\.in)$'
        THEN lower(u.email)
      ELSE NULL
    END
FROM auth.users AS u
WHERE p.id = u.id
  AND (p.full_name IS NULL OR p.email IS NULL);

ALTER TABLE public.profiles
  ALTER COLUMN full_name SET NOT NULL,
  ALTER COLUMN full_name SET DEFAULT '';

-- Normalise legacy phone numbers to 10-digit Indian mobiles, then enforce.
UPDATE public.profiles
SET phone_number = CASE
  WHEN phone_number IS NULL THEN NULL
  WHEN regexp_replace(phone_number, '\D', '', 'g') ~ '^91[6-9][0-9]{9}$'
    THEN right(regexp_replace(phone_number, '\D', '', 'g'), 10)
  WHEN regexp_replace(phone_number, '\D', '', 'g') ~ '^0[6-9][0-9]{9}$'
    THEN right(regexp_replace(phone_number, '\D', '', 'g'), 10)
  WHEN regexp_replace(phone_number, '\D', '', 'g') ~ '^[6-9][0-9]{9}$'
    THEN regexp_replace(phone_number, '\D', '', 'g')
  ELSE NULL
END;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_phone_number_format;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_phone_number_format
    CHECK (phone_number IS NULL OR phone_number ~ '^[6-9][0-9]{9}$');

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_email_gitam_domain;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_email_gitam_domain
    CHECK (
      email IS NULL
      OR email ~* '^[A-Za-z0-9._%+-]+@(student\.gitam\.edu|gitam\.in)$'
    );

-- One profile per email (auth.users already prevents duplicate auth emails;
-- this stops a second profile row ever being created for the same email).
CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_unique_idx
  ON public.profiles (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS profiles_created_at_idx ON public.profiles (created_at DESC);

-- updated_at maintenance.
CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_profiles_updated_at();

-- ------------------------------------------------- profiles: RLS + grants
-- Seller contact details are shown on public listings, so authenticated
-- users may read the profile columns a listing needs. Anonymous users get
-- nothing directly — public listing pages use the SECURITY DEFINER RPC
-- get_marketplace_seller_details() instead, which only exposes the seller
-- of one listing, to a signed-in user.
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, display_name, full_name, avatar_url, email, phone_number, roll_number, created_at, updated_at)
  ON public.profiles TO authenticated;
GRANT INSERT (id, display_name, full_name, email, phone_number, roll_number, avatar_url)
  ON public.profiles TO authenticated;
-- NOTE: email is deliberately NOT in the UPDATE column list: email is
-- read-only in the app and can only change via Supabase Auth itself.
GRANT UPDATE (display_name, full_name, phone_number, roll_number, avatar_url, updated_at)
  ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

DROP POLICY IF EXISTS "Authenticated members can read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Members can create their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Members can update their own profile" ON public.profiles;

CREATE POLICY "Authenticated members can read profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Members can create their own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Members can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- --------------------------------------- profiles: server-side upsert (RPC)
CREATE OR REPLACE FUNCTION public.upsert_my_profile(
  p_full_name text,
  p_phone_number text,
  p_roll_number text
)
RETURNS TABLE (
  id uuid, full_name text, display_name text, email text,
  phone_number text, roll_number text, avatar_url text, updated_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
-- Fix 2026-12-10: the RETURNS TABLE columns (id, full_name, ...) collide
-- with profiles column names, so Postgres reported "column reference 'id'
-- is ambiguous" on save. use_column makes column names win, and the
-- ON CONFLICT below now names the PK constraint instead of the column.
#variable_conflict use_column
DECLARE
  current_user_id uuid := auth.uid();
  user_email text := lower(auth.jwt() ->> 'email');
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required';
  END IF;
  IF user_email IS NULL
     OR user_email !~* '^[A-Za-z0-9._%+-]+@(student\.gitam\.edu|gitam\.in)$' THEN
    RAISE EXCEPTION 'Only GITAM email addresses are allowed to register.';
  END IF;
  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Enter your full name';
  END IF;
  IF p_phone_number IS NULL OR p_phone_number !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Enter a valid Indian 10-digit mobile number';
  END IF;
  IF p_roll_number IS NULL OR char_length(btrim(p_roll_number)) NOT BETWEEN 2 AND 64 THEN
    RAISE EXCEPTION 'Enter a valid roll number';
  END IF;

  RETURN QUERY
  INSERT INTO public.profiles (id, display_name, full_name, email, phone_number, roll_number)
  VALUES (current_user_id, left(btrim(p_full_name), 80), btrim(p_full_name), user_email, p_phone_number, btrim(p_roll_number))
  ON CONFLICT ON CONSTRAINT profiles_pkey DO UPDATE
  SET display_name = EXCLUDED.display_name,
      full_name = EXCLUDED.full_name,
      email = EXCLUDED.email,
      phone_number = EXCLUDED.phone_number,
      roll_number = EXCLUDED.roll_number,
      updated_at = now()
  RETURNING public.profiles.id, public.profiles.full_name, public.profiles.display_name,
    public.profiles.email, public.profiles.phone_number, public.profiles.roll_number,
    public.profiles.avatar_url, public.profiles.updated_at;
END;
$function$;
REVOKE ALL ON FUNCTION public.upsert_my_profile(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_my_profile(text, text, text) TO authenticated;

-- Keep the old listing-time contact saver working, but route it through the
-- same GITAM + phone + roll validation (it now requires a complete profile
-- via upsert semantics instead of silently creating a partial one).
CREATE OR REPLACE FUNCTION public.save_marketplace_seller_contact(
  p_phone_number text,
  p_roll_number text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  current_user_id uuid := auth.uid();
  user_metadata jsonb := auth.jwt() -> 'user_metadata';
  user_email text := auth.jwt() ->> 'email';
BEGIN
  IF current_user_id IS NULL THEN RAISE EXCEPTION 'Authentication is required'; END IF;
  IF user_email IS NULL
     OR lower(user_email) !~* '^[A-Za-z0-9._%+-]+@(student\.gitam\.edu|gitam\.in)$' THEN
    RAISE EXCEPTION 'Only GITAM email addresses are allowed to register.';
  END IF;
  PERFORM public.upsert_my_profile(
    left(coalesce(nullif(btrim(user_metadata ->> 'full_name'), ''),
                   nullif(btrim(user_metadata ->> 'name'), ''),
                   nullif(split_part(user_email, '@', 1), ''), 'Campus member'), 100),
    p_phone_number, p_roll_number);
END;
$function$;
REVOKE ALL ON FUNCTION public.save_marketplace_seller_contact(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_marketplace_seller_contact(text, text) TO authenticated;

-- ------------------------------------------- seller details: now with email
-- The old version returns fewer columns, so CREATE OR REPLACE cannot change
-- its return type (Postgres error 42P13). Drop it first, then recreate it.
DROP FUNCTION IF EXISTS public.get_marketplace_seller_details(uuid);
CREATE OR REPLACE FUNCTION public.get_marketplace_seller_details(p_listing_id uuid)
RETURNS TABLE (
  seller_id uuid, display_name text, full_name text, email text,
  avatar_url text, phone_number text, roll_number text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $function$
  SELECT profile.id, profile.display_name, profile.full_name, profile.email,
         profile.avatar_url, profile.phone_number, profile.roll_number
  FROM public.marketplace_listings AS listing
  JOIN public.profiles AS profile ON profile.id = listing.owner_id
  WHERE listing.id = p_listing_id AND auth.uid() IS NOT NULL;
$function$;
REVOKE ALL ON FUNCTION public.get_marketplace_seller_details(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_marketplace_seller_details(uuid) TO authenticated;

-- ------------------------------------------------------- listings: seller_id
-- FIX vs the original 0006: create a minimal profile row for any listing
-- owner who has none (e.g. signed up after migration 0002 seeded profiles
-- and never chatted/listed via the contact saver). Without this, the
-- seller_id backfill below violates the FK to profiles(id) on that listing.
-- full_name defaults to '' and email stays NULL for non-GITAM owners.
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
WHERE EXISTS (
  SELECT 1 FROM public.marketplace_listings AS l WHERE l.owner_id = users.id
)
AND NOT EXISTS (
  SELECT 1 FROM public.profiles AS p WHERE p.id = users.id
)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.marketplace_listings
  ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;

UPDATE public.marketplace_listings SET seller_id = owner_id WHERE seller_id IS NULL;
ALTER TABLE public.marketplace_listings ALTER COLUMN seller_id SET NOT NULL;
ALTER TABLE public.marketplace_listings
  ADD CONSTRAINT marketplace_listings_seller_is_owner CHECK (seller_id = owner_id);

CREATE OR REPLACE FUNCTION public.sync_listing_seller_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $function$
BEGIN
  NEW.seller_id := NEW.owner_id;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS sync_listing_seller_id ON public.marketplace_listings;
CREATE TRIGGER sync_listing_seller_id
  BEFORE INSERT OR UPDATE ON public.marketplace_listings
  FOR EACH ROW EXECUTE FUNCTION public.sync_listing_seller_id();

CREATE INDEX IF NOT EXISTS marketplace_listings_seller_id_idx
  ON public.marketplace_listings (seller_id);

-- ---------------------------------------------------------- listings: status
ALTER TABLE public.marketplace_listings
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'in_progress', 'sold', 'unavailable'));

CREATE INDEX IF NOT EXISTS marketplace_listings_status_created_idx
  ON public.marketplace_listings (status, created_at DESC);

-- Owner-only status change, server-side (RLS on UPDATE already limits this
-- to the owner, but the RPC makes the intent explicit and validates the value).
CREATE OR REPLACE FUNCTION public.update_listing_status(
  p_listing_id uuid,
  p_status text
)
RETURNS TABLE (id uuid, status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  updated_id uuid;
  updated_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication is required'; END IF;
  IF p_status NOT IN ('available', 'in_progress', 'sold', 'unavailable') THEN
    RAISE EXCEPTION 'Invalid listing status';
  END IF;
  UPDATE public.marketplace_listings
  SET status = p_status
  WHERE marketplace_listings.id = p_listing_id
    AND marketplace_listings.owner_id = auth.uid()
  RETURNING marketplace_listings.id, marketplace_listings.status
    INTO updated_id, updated_status;
  IF updated_id IS NULL THEN
    RAISE EXCEPTION 'Listing not found or you do not own it';
  END IF;
  RETURN QUERY SELECT updated_id, updated_status;
END;
$function$;
REVOKE ALL ON FUNCTION public.update_listing_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_listing_status(uuid, text) TO authenticated;

-- Listings RLS: keep the existing owner-only INSERT/UPDATE/DELETE and public
-- SELECT, and make the UPDATE check explicit that owner/seller cannot change
-- to another user (the trigger above enforces seller_id = owner_id anyway).
DROP POLICY IF EXISTS "Owners update their own listings" ON public.marketplace_listings;
CREATE POLICY "Owners update their own listings"
  ON public.marketplace_listings FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id AND auth.uid() = seller_id);

-- Realtime: status changes should reflect immediately for the seller's own
-- dashboard; the client also updates its local state optimistically.
DO $publication$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
         AND tablename = 'marketplace_listings'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.marketplace_listings;
  END IF;
END;
$publication$;
