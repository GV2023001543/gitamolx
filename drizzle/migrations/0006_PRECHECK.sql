-- PRE-CHECK for migration 0006 (GITAM-only) — run BEFORE the migration.
-- Read-only: these SELECTs change nothing. Run in Supabase Dashboard -> SQL Editor.
--
-- What each result means:
-- 1. If non_gitam_profiles > 0, the ORIGINAL 0006 would FAIL at
--    ADD CONSTRAINT profiles_email_gitam_domain (it backfills every profile's
--    email from auth.users, then forbids non-GITAM emails). Use the FIXED
--    0006 file instead — it leaves those emails NULL and the migration passes.
--    If non_gitam_profiles = 0, both files would pass, but the FIXED one is
--    still the safe choice.
-- 2. If listings_without_profile > 0, the original seller_id backfill would
--    fail on the FK to profiles(id). The FIXED 0006 seeds those profile rows
--    first, so it passes either way.
-- 3. Lists the affected rows so you can see exactly who is grandfathered.

-- 1. Profiles by email domain (from auth.users, the trustworthy source)
SELECT
  CASE
    WHEN lower(u.email) ~* '@(student\.gitam\.edu|gitam\.in)$' THEN 'gitam'
    ELSE 'non-gitam'
  END AS domain_group,
  count(*) AS profiles
FROM public.profiles AS p
JOIN auth.users AS u ON u.id = p.id
GROUP BY 1
ORDER BY 1;

-- 2. Listings whose owner has no profile row yet
SELECT count(*) AS listings_without_profile
FROM public.marketplace_listings AS l
WHERE NOT EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id = l.owner_id);

-- 3. The non-GITAM profiles that would be grandfathered (email shown only
--    to you in your own SQL Editor — do not share this output)
SELECT p.id, lower(u.email) AS auth_email, p.display_name
FROM public.profiles AS p
JOIN auth.users AS u ON u.id = p.id
WHERE lower(u.email) !~* '@(student\.gitam\.edu|gitam\.in)$'
ORDER BY u.email;
