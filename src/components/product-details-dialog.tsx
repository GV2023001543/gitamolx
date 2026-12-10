import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarDays, ExternalLink, Tag, UserRound, ZoomIn } from "lucide-react";
import { FlaticonIcon } from "@/components/flaticon-icon";
import { toast } from "sonner";
import { isGitamEmail, LISTING_STATUS_META, type ListingStatus } from "@/lib/gitam";
import { ListingStatusBadge } from "@/components/listing-status";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/components/product-card";
import { cn } from "@/lib/utils";

type SellerDetails = {
  avatar_url: string | null;
  display_name: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  roll_number: string | null;
  seller_id: string;
};

type ProductDetailsDialogProps = {
  item: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | null;
  onSignIn: () => void;
};

function formatPurchaseMonth(value: string | null | undefined) {
  if (!value) return null;
  const [year, month] = value.slice(0, 7).split("-").map(Number);
  if (!year || !month) return null;
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(
    new Date(year, month - 1),
  );
}

export function ProductDetailsDialog({
  item,
  open,
  onOpenChange,
  userId,
  onSignIn,
}: ProductDetailsDialogProps) {
  const [seller, setSeller] = useState<SellerDetails | null>(null);
  const [sellerLoading, setSellerLoading] = useState(false);
  const [sellerError, setSellerError] = useState<string | null>(null);
  const [likeCount, setLikeCount] = useState<number | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const listingId = item && typeof item.id === "string" ? item.id : null;

  useEffect(() => {
    if (!open || !item) return;

    let active = true;
    setSeller(null);
    setSellerError(null);
    setSellerLoading(false);
    setLikeCount(null);
    setIsLiked(false);
    setLikeError(null);
    setLikeLoading(false);
    setSelectedImageIndex(0);

    if (!userId)
      return () => {
        active = false;
      };
    if (!listingId) {
      setSellerError("Seller contact details are available for marketplace listings only.");
      setLikeError("Likes are available for marketplace listings only.");
      return () => {
        active = false;
      };
    }

    setSellerLoading(true);

    const loadLikes = async () => {
      const { data, error } = await supabase
        .from("marketplace_listing_likes")
        .select("user_id")
        .eq("listing_id", listingId);

      if (!active) return;
      if (error) {
        console.error("Could not load listing likes:", error);
        setLikeError("Likes could not be loaded. Please try again.");
        return;
      }

      setLikeCount(data.length);
      setIsLiked(data.some((like) => like.user_id === userId));
      setLikeError(null);
    };

    const loadSeller = async () => {
      const { data, error } = await supabase.rpc("get_marketplace_seller_details", {
        p_listing_id: listingId,
      });

      if (!active) return;
      setSellerLoading(false);
      if (error) {
        console.error("Could not load seller contact details:", error);
        setSellerError("Seller contact details could not be loaded. Please try again.");
        return;
      }

      const details = data[0];
      if (!details) {
        setSellerError("Seller contact details are not available for this listing yet.");
        return;
      }

      setSeller(details);
    };

    void loadSeller();
    void loadLikes();

    const channel = supabase
      .channel(`listing-likes-${listingId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "marketplace_listing_likes",
          filter: `listing_id=eq.${listingId}`,
        },
        () => void loadLikes(),
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "marketplace_listing_likes",
        },
        (payload) => {
          if (payload.old["listing_id"] === listingId) void loadLikes();
        },
      )
      .subscribe((status) => {
        if (active && status === "CHANNEL_ERROR") {
          console.error("Could not subscribe to listing like updates.");
          setLikeError("Live like updates are unavailable.");
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [item, listingId, open, userId]);

  const toggleLike = async () => {
    if (!userId) {
      onSignIn();
      return;
    }
    if (!listingId || likeLoading || likeCount === null) return;

    setLikeLoading(true);
    try {
      const result = isLiked
        ? await supabase
            .from("marketplace_listing_likes")
            .delete()
            .eq("listing_id", listingId)
            .eq("user_id", userId)
        : await supabase.from("marketplace_listing_likes").insert({
            listing_id: listingId,
            user_id: userId,
          });

      if (result.error) throw result.error;

      const { data, error } = await supabase
        .from("marketplace_listing_likes")
        .select("user_id")
        .eq("listing_id", listingId);
      if (error) throw error;

      setLikeCount(data.length);
      setIsLiked(data.some((like) => like.user_id === userId));
      setLikeError(null);
    } catch (error) {
      console.error("Could not update listing like:", error);
      toast.error("Could not update your like. Please try again.");
    } finally {
      setLikeLoading(false);
    }
  };

  if (!item) return null;

  const purchaseMonth = formatPurchaseMonth(item.purchaseMonth);
  const productImages = item.images?.length ? item.images : [item.image];
  const productThumbnails = item.thumbnails?.length ? item.thumbnails : productImages;
  const selectedImage = productImages[selectedImageIndex] ?? item.image;
  const sellerName = seller?.full_name?.trim() || seller?.display_name || "";
  const sellerInitials =
    sellerName
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "OB";
  const sellerStatus = (item.status ?? "available") as ListingStatus;
  const sellerVerified = seller?.email ? isGitamEmail(seller.email) : false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-0 sm:max-w-2xl">
        <div className="grid gap-5 p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="pr-8 text-xl">{item.title}</DialogTitle>
            <DialogDescription>Marketplace listing details</DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="space-y-4">
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label={`View full-size image of ${item.title}`}
                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <img
                      src={selectedImage}
                      alt={`${item.title}, photo ${selectedImageIndex + 1}`}
                      className="aspect-[4/3] w-full rounded-xl bg-muted object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 right-3 rounded-full bg-background/90 p-2 text-foreground shadow-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <ZoomIn className="size-4" />
                    </span>
                  </button>
                </DialogTrigger>
                <DialogContent className="block max-h-[90vh] w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] overflow-hidden border-0 bg-black/95 p-2 text-white sm:max-w-6xl">
                  <DialogHeader className="sr-only">
                    <DialogTitle>Full-size image: {item.title}</DialogTitle>
                    <DialogDescription>
                      Press Escape or close this dialog to return to the listing.
                    </DialogDescription>
                  </DialogHeader>
                  <img
                    src={selectedImage}
                    alt={`${item.title}, photo ${selectedImageIndex + 1}`}
                    className="mx-auto max-h-[84vh] w-full rounded-md object-contain"
                  />
                </DialogContent>
              </Dialog>
              {productImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {productImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      aria-label={`View photo ${index + 1}`}
                      aria-pressed={selectedImageIndex === index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={cn(
                        "shrink-0 overflow-hidden rounded-lg border-2",
                        selectedImageIndex === index ? "border-primary" : "border-transparent",
                      )}
                    >
                      <img
                        src={productThumbnails[index] ?? image}
                        alt=""
                        className="size-16 object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
              <div>
                <h3 className="text-sm font-semibold">Description</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {item.description?.trim() || "The seller hasn't added a description."}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <section className="rounded-xl border border-input p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ListingStatusBadge status={sellerStatus} />
                  {sellerStatus === "sold" && (
                    <span className="text-xs font-medium text-muted-foreground">
                      This item has been sold and is not purchasable.
                    </span>
                  )}
                  {sellerStatus === "in_progress" && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {LISTING_STATUS_META.in_progress.description}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">{item.price}</p>
                {item.originalPrice != null && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Original price: ₹{item.originalPrice.toLocaleString("en-IN")}
                  </p>
                )}
                <div className="mt-4 space-y-3 text-sm">
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <FlaticonIcon name="pin" size={16} />
                    {item.location}
                  </p>
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Tag className="size-4 shrink-0" />
                    {item.category}
                  </p>
                  {purchaseMonth && (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="size-4 shrink-0" />
                      Bought {purchaseMonth}
                    </p>
                  )}
                  {listingId && (
                    <Link
                      to="/listings/$id"
                      params={{ id: listingId }}
                      className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-primary hover:underline"
                    >
                      Open shareable listing page
                      <ExternalLink className="size-3.5" />
                    </Link>
                  )}
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <UserRound className="size-4 shrink-0" />
                    {item.time}
                  </p>
                </div>
              </section>

              <section
                className="rounded-xl border border-input p-4"
                aria-label="Seller information"
              >
                <h3 className="text-sm font-semibold">Seller Information</h3>
                {!userId ? (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Sign in to view seller contact details and like this item.
                    </p>
                    <Button className="w-full" onClick={onSignIn}>
                      Sign in
                    </Button>
                  </div>
                ) : sellerLoading ? (
                  <p className="mt-3 text-sm text-muted-foreground">Loading seller details…</p>
                ) : seller ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={seller.avatar_url ?? undefined} alt="" />
                        <AvatarFallback>{sellerInitials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{sellerName}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          {sellerVerified ? (
                            <>
                              <BadgeCheck className="size-3.5 text-emerald-600" />
                              Verified GITAM seller
                            </>
                          ) : (
                            "GITAM student"
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      {seller.email ? (
                        <a
                          href={`mailto:${seller.email}`}
                          className="flex items-center gap-2 break-all text-primary hover:underline"
                        >
                          <FlaticonIcon name="envelope" size={16} />
                          {seller.email}
                        </a>
                      ) : (
                        <p className="text-muted-foreground">Email not available.</p>
                      )}
                      {seller.phone_number ? (
                        <a
                          href={`tel:+91${seller.phone_number}`}
                          className="flex items-center gap-2 text-primary hover:underline"
                        >
                          <FlaticonIcon name="phone" size={16} />
                          +91 {seller.phone_number}
                        </a>
                      ) : (
                        <p className="text-muted-foreground">Phone number not available.</p>
                      )}
                      <p className="text-muted-foreground">
                        Roll number: {seller.roll_number || "Not available"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-destructive">
                    {sellerError ?? "Seller contact details are unavailable."}
                  </p>
                )}
              </section>

              {userId && (
                <div>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => void toggleLike()}
                    disabled={likeLoading || likeCount === null}
                    aria-pressed={isLiked}
                  >
                    <FlaticonIcon
                      name="love"
                      size={16}
                      tone={isLiked ? "primary" : "default"}
                      className="mr-2"
                    />
                    {likeLoading
                      ? "Updating…"
                      : likeCount === null
                        ? "Loading likes…"
                        : `${isLiked ? "Liked" : "Like"} · ${likeCount}`}
                  </Button>
                  {likeError && (
                    <p className="mt-2 text-center text-xs text-destructive">{likeError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
