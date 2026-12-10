import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isGitamEmail, type ListingStatus } from "@/lib/gitam";
import type { Database } from "@/integrations/supabase/types";

export type PublicListing = {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number | null;
  purchaseMonth: string | null;
  category: string;
  location: string;
  createdAt: string;
  images: string[];
  status: ListingStatus;
  sellerId: string | null;
  sellerName: string | null;
  sellerVerifiedGitam: boolean;
};

function resolvePublicImageUrl(supabaseUrl: string, bucket: string, storagePath: string): string {
  const base = supabaseUrl.replace(/\/+$/, "");
  const cleanPath = storagePath.replace(/^\/+/, "");
  return `${base}/storage/v1/object/public/${bucket}/${cleanPath}`;
}

const LISTING_COLUMNS =
  "id,title,description,price,original_price,purchase_month,category,location,image_url,created_at,status,seller_id,owner_id";

// Prefer the service-role client (bypasses RLS, so it can also read the
// seller's profile). The live Netlify deployment has no SUPABASE_URL /
// SUPABASE_SERVICE_ROLE_KEY in its server environment, and the admin client
// throws on first use when those are missing — which used to make every
// shareable listing page render "Listing not found". Fall back to the public
// anon client in that case: RLS lets anon SELECT marketplace listings and
// listing image paths, so the listing still renders. The profiles lookup is
// authenticated-only, so in fallback mode sellerName stays null and
// sellerVerifiedGitam stays false — the listing itself is unaffected.
async function getListingDbClient(): Promise<SupabaseClient<Database>> {
  if (process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return supabaseAdmin;
  }
  const { supabase } = await import("@/integrations/supabase/client");
  return supabase;
}

// The public Supabase URL is also needed to build public storage URLs. The
// build-time VITE_ value is the fallback when the server environment has
// neither SUPABASE_URL nor VITE_SUPABASE_URL (as on the live Netlify
// deployment); process.env SUPABASE_URL still wins when it is set.
function resolveSupabaseUrl(): string | undefined {
  return (
    process.env["SUPABASE_URL"] ??
    import.meta.env["VITE_SUPABASE_URL"] ??
    process.env["VITE_SUPABASE_URL"]
  );
}

export const getPublicListingsByCategory = createServerFn({ method: "GET" })
  .inputValidator((categoryLabel: string) => categoryLabel)
  .handler(async ({ data: categoryLabel }): Promise<PublicListing[]> => {
    try {
      const supabaseUrl = resolveSupabaseUrl();
      if (!supabaseUrl) return [];

      const db = await getListingDbClient();
      // Unavailable listings are hidden from default browse/search results.
      const { data: listings, error } = await db
        .from("marketplace_listings")
        .select(LISTING_COLUMNS)
        .eq("category", categoryLabel)
        .neq("status", "unavailable")
        .order("created_at", { ascending: false })
        .limit(48);

      if (error || !listings?.length) return [];

      const { data: media } = await db
        .from("marketplace_listing_images")
        .select("listing_id,storage_path,position")
        .in(
          "listing_id",
          listings.map((item) => item.id),
        )
        .order("position", { ascending: true });

      const imagesByListing = new Map<string, string[]>();
      for (const row of media ?? []) {
        const url = resolvePublicImageUrl(
          supabaseUrl,
          "marketplace-listing-images",
          row.storage_path,
        );
        imagesByListing.set(row.listing_id, [...(imagesByListing.get(row.listing_id) ?? []), url]);
      }

      return listings.map((item) => {
        const itemImages = imagesByListing.get(item.id);
        const fallback = item.image_url || "/images/laptop.jpg";
        return {
          id: item.id,
          title: item.title,
          description: item.description,
          price: Number(item.price),
          originalPrice: item.original_price,
          purchaseMonth: item.purchase_month,
          category: item.category,
          location: item.location,
          createdAt: item.created_at,
          images: itemImages?.length ? itemImages : [fallback],
          status: (item.status ?? "available") as ListingStatus,
          sellerId: item.seller_id ?? item.owner_id ?? null,
          sellerName: null,
          sellerVerifiedGitam: false,
        };
      });
    } catch {
      return [];
    }
  });

export const getPublicListingById = createServerFn({ method: "GET" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }): Promise<PublicListing | null> => {
    try {
      const supabaseUrl = resolveSupabaseUrl();
      if (!supabaseUrl) return null;

      const db = await getListingDbClient();
      const { data: listing, error } = await db
        .from("marketplace_listings")
        .select(LISTING_COLUMNS)
        .eq("id", id)
        .maybeSingle();

      if (error || !listing) return null;

      const { data: media } = await db
        .from("marketplace_listing_images")
        .select("storage_path,position")
        .eq("listing_id", listing.id)
        .order("position", { ascending: true });

      const images =
        media?.map((row) =>
          resolvePublicImageUrl(supabaseUrl, "marketplace-listing-images", row.storage_path),
        ) ?? [];

      const fallback = listing.image_url || "/images/laptop.jpg";

      // Seller name + GITAM verification for the public page. Phone, email
      // and roll number are NOT exposed here — they are shown only to
      // signed-in users in the in-app product details dialog.
      let sellerName: string | null = null;
      let sellerVerifiedGitam = false;
      const sellerId = listing.seller_id ?? listing.owner_id ?? null;
      if (sellerId) {
        // Under the anon fallback this returns nothing: profiles SELECT is
        // authenticated-only. sellerName/sellerVerifiedGitam then stay at
        // their null/false defaults and the listing still renders.
        const { data: profile } = await db
          .from("profiles")
          .select("full_name,display_name,email")
          .eq("id", sellerId)
          .maybeSingle();
        if (profile) {
          sellerName = profile.full_name || profile.display_name || null;
          sellerVerifiedGitam = isGitamEmail(profile.email ?? "");
        }
      }

      return {
        id: listing.id,
        title: listing.title,
        description: listing.description,
        price: Number(listing.price),
        originalPrice: listing.original_price,
        purchaseMonth: listing.purchase_month,
        category: listing.category,
        location: listing.location,
        createdAt: listing.created_at,
        images: images.length ? images : [fallback],
        status: (listing.status ?? "available") as ListingStatus,
        sellerId,
        sellerName,
        sellerVerifiedGitam,
      };
    } catch {
      return null;
    }
  });
