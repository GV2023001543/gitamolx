# GITAM-Only Registration, Verified Seller Profiles & Listing Status

Enhancement to the existing OLX Bazaar app (`olxbazaar.store`). No rebuild,
no redesign — the existing UI, branding, listings, chat, likes and storage
flows are preserved. The uploaded `ss.zip` was empty (22 bytes, no files),
so this update was built on the latest codebase already in the project
(`gitamolx`, including the Forgot Password change).

## Deploy in this order

1. **Run the database migration first** — Supabase Dashboard → SQL Editor →
   paste `drizzle/migrations/0006_gitam_only_profiles_and_listing_status.sql` → Run.
   It is idempotent for the new columns and preserves all existing data:
   existing listings get `seller_id = owner_id` and `status = 'available'`;
   no account or listing is deleted.
2. Deploy this code (Vercel / Netlify as before).
3. Optional extra layer: deploy the Auth hook and wire it —
   `supabase functions deploy validate-gitam-email`, then Dashboard →
   Authentication → Hooks → "Before User Created" → select it. It rejects
   non-GITAM signups before the auth user is created. **Not required:**
   the profile gate below protects listings even if the hook is never wired.
4. Supabase Auth settings to confirm (Dashboard → Authentication):
   Confirm email stays **ON** (existing behaviour) — users must verify
   their GITAM email before signing in.

## What changed

### 1. GITAM-only registration — `src/components/auth-page.tsx`, `auth-dialog.tsx`, `src/lib/gitam.ts`
- Signup accepts only `@student.gitam.edu` and `@gitam.in`, frontend and
  server-side, with the exact message: "Only GITAM email addresses are allowed to register."
- Signup form now collects: Full Name, GITAM Email, Phone Number
  (Indian 10-digit, `+91` accepted and normalised), Roll Number,
  Password, Confirm Password — plus a consent checkbox stating that name,
  GITAM email, phone and roll number will be visible on public listings.
- "GITAM Community Only" badge on the signup page.
- Email verification uses the existing Supabase confirmation flow.
  After confirmation, the profile is created on first sign-in from the
  signup metadata via the server-validated RPC (see below).
- `auth-dialog.tsx` (the compact dialog) also enforces the GITAM domain.

### 2. Profiles — `src/lib/profile.ts`, `src/components/profile-page.tsx`, `src/routes/profile.tsx`
- New `/profile` page: view/edit full name, phone, roll number. Email is
  read-only (disabled input). Roll number is locked after saving and can
  only be changed by the owner from this page ("Change roll number").
  Shows Email verified / Profile complete badges.
- Profile is saved via `upsert_my_profile()` — a `SECURITY DEFINER` RPC
  that reads the email from `auth.jwt()` (never from the client), rejects
  non-GITAM emails, validates the phone (`^[6-9][0-9]{9}$`) and roll
  number (2–64 chars) server-side, and upserts `profiles` by `auth.uid()`.
- `profiles` gained `full_name`, `email`, `created_at` (backfilled from
  `display_name` / `auth.users.email`); `display_name` is kept in sync
  for existing chat/seller code. Phone numbers are normalised to
  10-digit Indian mobiles in the migration; invalid legacy values become
  NULL rather than invented data. Unique index on `lower(email)`.

### 3. Seller info on listings — `listing-dialog.tsx`, `product-details-dialog.tsx`, `routes/listings/$id.tsx`, `lib/public-listings.ts`
- The create-listing form no longer asks for phone / roll number at all.
  It loads the seller's profile, shows it as "Seller information — from
  your profile", and blocks publishing (button disabled + server re-check
  in `onSubmit`) until the profile is complete.
- New listings are inserted with `owner_id`, `seller_id` (same user) and
  `status = 'available'`. A DB trigger forces `seller_id = owner_id`, so
  a client can never reassign a listing to another seller.
- Product details dialog: dedicated **Seller Information** card with
  seller name, Verified GITAM seller badge, `mailto:` email, `tel:` phone
  (+91), and roll number. Seller details come from
  `get_marketplace_seller_details()` (now also returns email/full_name),
  only for signed-in users (existing privacy behaviour).
- Public `/listings/$id` page: status badge + Seller Information card
  (name + Verified GITAM badge; phone/email/roll shown only to signed-in
  users in the app).

### 4. Listing status — `src/lib/gitam.ts`, `components/listing-status.tsx`, `product-card.tsx`, `routes/index.tsx`, `routes/category/$slug.tsx`
- Statuses: `available` (green), `in_progress` (orange), `sold` (grey/red
  SOLD overlay), `unavailable` (grey). Default `available`, constrained
  by a DB `CHECK`.
- Sellers change status from a dropdown on their own cards in **My Listings**
  only. Status updates call `update_listing_status()` (owner-only RPC,
  with a direct RLS-protected update as fallback) and update the UI
  immediately, no refresh. Marking as Sold asks for confirmation first
  and can be reversed to Available.
- Badges on product cards, the details dialog, the public listing page
  and category pages. Sold items stay visible with a SOLD label and are
  not purchasable; In Progress items stay visible with a note.
- Unavailable items are hidden from default browse/search/category
  results, but sellers still see their own in My Listings. A status
  filter was added to the Filters popover (All / Available / In Progress /
  Sold / Unavailable).

### 5. Security / RLS (migration 0006)
- `profiles`: authenticated users can read the columns a listing needs;
  insert/update only their own row (`auth.uid() = id`); `email` is not
  in the UPDATE column grant, so it cannot be changed from the app.
- `marketplace_listings`: existing owner-only INSERT/UPDATE/DELETE and
  public SELECT kept; UPDATE check now also requires
  `auth.uid() = seller_id`. The trigger + `seller_id = owner_id` check
  prevent seller reassignment.
- No service-role key is used in frontend code; the server admin client
  is only used in the existing server functions.
- Existing non-GITAM accounts: **grandfathered** — they keep working for
  sign-in/browsing and their existing listings stay visible, but
  `upsert_my_profile()` rejects their email, so they cannot complete a
  profile or create new listings. They need a new GITAM account. This
  was chosen over deleting accounts or rewriting their email.

## Files changed / added
- Added: `src/lib/gitam.ts`, `src/lib/profile.ts`,
  `src/components/profile-page.tsx`, `src/routes/profile.tsx`,
  `src/components/listing-status.tsx`,
  `drizzle/migrations/0006_gitam_only_profiles_and_listing_status.sql`,
  `supabase/functions/validate-gitam-email/index.ts`,
  `src/test/gitam.test.ts`, this file.
- Modified: `src/components/auth-page.tsx`, `src/components/auth-dialog.tsx`,
  `src/components/listing-dialog.tsx`, `src/components/product-details-dialog.tsx`,
  `src/components/product-card.tsx`, `src/routes/index.tsx`,
  `src/routes/listings/$id.tsx`, `src/routes/category/$slug.tsx`,
  `src/lib/public-listings.ts`, `src/integrations/supabase/types.ts`,
  `src/test/app-routing.test.tsx` (added `/profile`).

## Testing
- `npm test` — new `src/test/gitam.test.ts` covers: both GITAM domains
  accepted; Gmail/Outlook/Yahoo and lookalike domains rejected; exact
  rejection message; Indian phone validation (+91 normalisation, invalid
  numbers rejected); roll-number validation; profile-completeness gate;
  the four statuses and their purchasability. Routing test now also
  matches `/profile`.
- `npm run build` — run before deploying; it also regenerates
  `src/routeTree.gen.ts` for the new `/profile` route.
- **Not yet tested live** (no Supabase credentials were available in this
  session, and the live DB was not touched): run the acceptance checklist
  below on staging/live after applying migration 0006, with real GITAM
  test accounts.

## Acceptance checklist (run live after migration)
1. `@student.gitam.edu` can register and verify. 2. `@gitam.in` can register
   and verify. 3. Gmail/Outlook/Yahoo rejected with the exact message.
4. Invalid phone rejected at signup and on `/profile`. 5. Duplicate email
   rejected (Supabase Auth + unique profile email index). 6. Profile row
   saved correctly in Supabase. 7. Seller name/email/phone/roll appear on
   the product details dialog. 8. Create-listing asks for no seller fields.
9. Another user cannot edit your profile or listings (RLS) or change a
   listing's status. 10. Existing products/accounts still work.
11. Desktop + mobile layout unchanged apart from the new badge/card/filter.
