ALTER TABLE public.marketplace_listings
  ADD COLUMN original_price numeric(10, 2) CHECK (original_price IS NULL OR original_price >= 0),
  ADD COLUMN purchase_month date CHECK (
    purchase_month IS NULL OR EXTRACT(DAY FROM purchase_month) = 1
  ),
  ALTER COLUMN image_url DROP DEFAULT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'marketplace-listing-images',
  'marketplace-listing-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public can view marketplace listing images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'marketplace-listing-images');

CREATE POLICY "Users upload their own marketplace listing images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'marketplace-listing-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete their own marketplace listing images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'marketplace-listing-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
