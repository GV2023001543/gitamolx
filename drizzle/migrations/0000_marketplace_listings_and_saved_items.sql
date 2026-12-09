CREATE TABLE public.marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  image_url text NOT NULL DEFAULT '/images/laptop.jpg',
  location text NOT NULL DEFAULT 'GITAM VSP',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.marketplace_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_listings TO authenticated;
GRANT ALL ON public.marketplace_listings TO service_role;

ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can browse marketplace listings"
  ON public.marketplace_listings
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Signed-in users create their own listings"
  ON public.marketplace_listings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners update their own listings"
  ON public.marketplace_listings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners delete their own listings"
  ON public.marketplace_listings
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE INDEX marketplace_listings_owner_id_idx ON public.marketplace_listings (owner_id);
CREATE INDEX marketplace_listings_category_created_idx ON public.marketplace_listings (category, created_at DESC);

CREATE TABLE public.marketplace_favorites (
  user_id uuid NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

GRANT SELECT, INSERT, DELETE ON public.marketplace_favorites TO authenticated;
GRANT ALL ON public.marketplace_favorites TO service_role;

ALTER TABLE public.marketplace_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their own saved items"
  ON public.marketplace_favorites
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users save items for themselves"
  ON public.marketplace_favorites
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users remove their own saved items"
  ON public.marketplace_favorites
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

INSERT INTO public.marketplace_listings
  (id, owner_id, title, description, category, price, image_url, location, created_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'HP Pavilion 15 (i5, 8GB, 512GB)', 'Lightly used laptop, ideal for coursework and everyday study.', 'Laptops & Computers', 32000, '/images/laptop.jpg', 'GITAM VSP', now() - interval '2 hours'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'CSE 3rd Yr Books (All Subjects)', 'Complete set of core third-year computer science books.', 'Books & Notes', 1500, '/images/books.jpg', 'GITAM VSP', now() - interval '5 hours'),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000003', 'Ergonomic Study Chair', 'Comfortable mesh chair with adjustable armrests.', 'Furniture & Home', 3000, '/images/chair.jpg', 'GITAM VSP', now() - interval '8 hours'),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000004', 'Yonex Badminton Racket (Pair)', 'Two rackets and one shuttlecock, ready for the court.', 'Sports & Fitness', 2200, '/images/badminton.jpg', 'GITAM VSP', now() - interval '12 hours');