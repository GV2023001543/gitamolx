UPDATE storage.buckets
SET file_size_limit = 1048576,
    allowed_mime_types = ARRAY['image/webp']::text[]
WHERE id IN ('marketplace-listing-images', 'community-chat-images');

CREATE TABLE public.marketplace_listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  position smallint NOT NULL CHECK (position IN (0, 1)),
  storage_path text NOT NULL,
  thumbnail_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, position),
  CHECK (left(storage_path, length(owner_id::text) + 1) = owner_id::text || '/'),
  CHECK (left(thumbnail_path, length(owner_id::text) + 1) = owner_id::text || '/')
);

CREATE INDEX marketplace_listing_images_listing_id_position_idx
  ON public.marketplace_listing_images (listing_id, position);
CREATE INDEX marketplace_listing_images_owner_id_idx
  ON public.marketplace_listing_images (owner_id);

ALTER TABLE public.marketplace_listing_images ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.marketplace_listing_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.marketplace_listing_images TO authenticated;
GRANT ALL ON public.marketplace_listing_images TO service_role;

CREATE POLICY "Anyone can view marketplace listing image paths"
  ON public.marketplace_listing_images
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Owners add their own listing image paths"
  ON public.marketplace_listing_images
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1
      FROM public.marketplace_listings AS listing
      WHERE listing.id = listing_id
        AND listing.owner_id = auth.uid()
    )
  );

CREATE POLICY "Owners update their own listing image paths"
  ON public.marketplace_listing_images
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1
      FROM public.marketplace_listings AS listing
      WHERE listing.id = listing_id
        AND listing.owner_id = auth.uid()
    )
  );

CREATE POLICY "Owners delete their own listing image paths"
  ON public.marketplace_listing_images
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE OR REPLACE FUNCTION public.validate_marketplace_listing_image_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.marketplace_listings AS listing
    WHERE listing.id = NEW.listing_id
      AND listing.owner_id = NEW.owner_id
  ) THEN
    RAISE EXCEPTION 'Listing image owner must match the listing owner';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER validate_marketplace_listing_image_owner
  BEFORE INSERT OR UPDATE ON public.marketplace_listing_images
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_marketplace_listing_image_owner();

CREATE TABLE public.marketplace_storage_cleanup_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL CHECK (
    bucket_id IN ('marketplace-listing-images', 'community-chat-images')
  ),
  object_path text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error text,
  outcome text NOT NULL DEFAULT 'pending' CHECK (outcome IN ('pending', 'deleted', 'retained')),
  completed_at timestamptz,
  UNIQUE (bucket_id, object_path)
);

CREATE INDEX marketplace_storage_cleanup_pending_idx
  ON public.marketplace_storage_cleanup_queue (created_at)
  WHERE completed_at IS NULL;
CREATE INDEX marketplace_storage_cleanup_owner_pending_idx
  ON public.marketplace_storage_cleanup_queue (owner_id, created_at)
  WHERE completed_at IS NULL;

ALTER TABLE public.marketplace_storage_cleanup_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.marketplace_storage_cleanup_queue FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.marketplace_storage_cleanup_queue TO service_role;

CREATE OR REPLACE FUNCTION public.queue_deleted_listing_image_paths()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.marketplace_storage_cleanup_queue
    (bucket_id, object_path, owner_id)
  VALUES
    ('marketplace-listing-images', OLD.storage_path, OLD.owner_id),
    ('marketplace-listing-images', OLD.thumbnail_path, OLD.owner_id)
  ON CONFLICT (bucket_id, object_path) DO UPDATE
  SET owner_id = EXCLUDED.owner_id,
      attempts = 0,
      last_error = NULL,
      outcome = 'pending',
      completed_at = NULL;
  RETURN OLD;
END;
$function$;

CREATE TRIGGER queue_deleted_listing_image_paths
  BEFORE DELETE ON public.marketplace_listing_images
  FOR EACH ROW
  EXECUTE FUNCTION public.queue_deleted_listing_image_paths();

CREATE OR REPLACE FUNCTION public.queue_deleted_legacy_listing_image_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  marker text := '/storage/v1/object/public/marketplace-listing-images/';
  marker_position integer;
  -- Renamed from object_path (2026-12-10): the old name collided with the
  -- marketplace_storage_cleanup_queue.object_path column, causing Postgres
  -- error 42702 "column reference object_path is ambiguous" on DELETE of
  -- any listing with a full storage image_url.
  extracted_path text;
BEGIN
  marker_position := strpos(OLD.image_url, marker);
  IF marker_position > 0 THEN
    extracted_path := substring(
      OLD.image_url
      FROM marker_position + length(marker)
    );
    IF left(extracted_path, length(OLD.owner_id::text) + 1) = OLD.owner_id::text || '/' THEN
      INSERT INTO public.marketplace_storage_cleanup_queue
        (bucket_id, object_path, owner_id)
      VALUES ('marketplace-listing-images', extracted_path, OLD.owner_id)
      ON CONFLICT (bucket_id, object_path) DO UPDATE
      SET owner_id = EXCLUDED.owner_id,
          attempts = 0,
          last_error = NULL,
          outcome = 'pending',
          completed_at = NULL;
    END IF;
  END IF;
  RETURN OLD;
END;
$function$;

CREATE TRIGGER queue_deleted_legacy_listing_image_path
  BEFORE DELETE ON public.marketplace_listings
  FOR EACH ROW
  EXECUTE FUNCTION public.queue_deleted_legacy_listing_image_path();

CREATE TABLE public.storage_upload_failures (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bucket_id text NOT NULL CHECK (
    bucket_id IN ('marketplace-listing-images', 'community-chat-images')
  ),
  failure_day date NOT NULL DEFAULT current_date,
  failure_count integer NOT NULL DEFAULT 1 CHECK (failure_count > 0),
  PRIMARY KEY (user_id, bucket_id, failure_day)
);

ALTER TABLE public.storage_upload_failures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.storage_upload_failures FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.storage_upload_failures TO service_role;

CREATE OR REPLACE FUNCTION public.record_storage_upload_failure(p_bucket_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required';
  END IF;
  IF p_bucket_id NOT IN ('marketplace-listing-images', 'community-chat-images') THEN
    RAISE EXCEPTION 'Unsupported storage bucket';
  END IF;

  INSERT INTO public.storage_upload_failures (user_id, bucket_id, failure_day)
  VALUES (current_user_id, p_bucket_id, current_date)
  ON CONFLICT (user_id, bucket_id, failure_day)
  DO UPDATE SET failure_count = public.storage_upload_failures.failure_count + 1;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_storage_upload_failure(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_storage_upload_failure(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.queue_owned_storage_cleanup(
  p_bucket_id text,
  p_object_path text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required';
  END IF;
  IF p_bucket_id NOT IN ('marketplace-listing-images', 'community-chat-images')
     OR p_object_path IS NULL
     OR left(p_object_path, length(current_user_id::text) + 1) <> current_user_id::text || '/'
     OR position('..' IN p_object_path) > 0 THEN
    RAISE EXCEPTION 'Storage cleanup path is not owned by the current user';
  END IF;

  INSERT INTO public.marketplace_storage_cleanup_queue
    (bucket_id, object_path, owner_id)
  VALUES (p_bucket_id, p_object_path, current_user_id)
  ON CONFLICT (bucket_id, object_path) DO UPDATE
  SET owner_id = EXCLUDED.owner_id,
      attempts = 0,
      last_error = NULL,
      outcome = 'pending',
      completed_at = NULL;
END;
$function$;

REVOKE ALL ON FUNCTION public.queue_owned_storage_cleanup(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_owned_storage_cleanup(text, text)
  TO authenticated;

CREATE POLICY "Users update their own marketplace listing images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'marketplace-listing-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'marketplace-listing-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
