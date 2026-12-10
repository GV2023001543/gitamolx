import { createServerFn } from "@tanstack/react-start";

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
};

function resolvePublicImageUrl(supabaseUrl: string, bucket: string, storagePath: string): string {
  const base = supabaseUrl.replace(/\/+$/, "");
  const cleanPath = storagePath.replace(/^\/+/, "");
  return `${base}/storage/v1/object/public/${bucket}/${cleanPath}`;
}

export const getPublicListingsByCategory = createServerFn({ method: "GET" })
  .inputValidator((categoryLabel: string) => categoryLabel)
  .handler(async ({ data: categoryLabel }): Promise<PublicListing[]> => {
    try {
      const supabaseUrl = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
      if (!supabaseUrl) return [];

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: listings, error } = await supabaseAdmin
        .from("marketplace_listings")
        .select(
          "id,title,description,price,original_price,purchase_month,category,location,image_url,created_at",
        )
        .eq("category", categoryLabel)
        .order("created_at", { ascending: false })
        .limit(48);

      if (error || !listings?.length) return [];

      const { data: media } = await supabaseAdmin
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
      const supabaseUrl = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
      if (!supabaseUrl) return null;

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: listing, error } = await supabaseAdmin
        .from("marketplace_listings")
        .select(
          "id,title,description,price,original_price,purchase_month,category,location,image_url,created_at",
        )
        .eq("id", id)
        .maybeSingle();

      if (error || !listing) return null;

      const { data: media } = await supabaseAdmin
        .from("marketplace_listing_images")
        .select("storage_path,position")
        .eq("listing_id", listing.id)
        .order("position", { ascending: true });

      const images =
        media?.map((row) =>
          resolvePublicImageUrl(supabaseUrl, "marketplace-listing-images", row.storage_path),
        ) ?? [];

      const fallback = listing.image_url || "/images/laptop.jpg";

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
      };
    } catch {
      return null;
    }
  });
