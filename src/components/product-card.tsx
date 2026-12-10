import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Package, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LISTING_STATUSES, LISTING_STATUS_META, type ListingStatus } from "@/lib/gitam";
import { ListingStatusBadge } from "@/components/listing-status";

export type Product = {
  id: string | number;
  image: string;
  thumbnail?: string;
  images?: string[];
  thumbnails?: string[];
  title: string;
  price: string;
  location: string;
  time: string;
  category: string;
  description?: string;
  ownerId?: string;
  sellerId?: string;
  status?: ListingStatus | string;
  originalPrice?: number | null;
  purchaseMonth?: string | null;
};

function formatPurchaseMonth(value: string | null | undefined) {
  if (!value) return null;
  const [year, month] = value.slice(0, 7).split("-").map(Number);
  if (!year || !month) return null;
  return new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(
    new Date(year, month - 1),
  );
}

export function ProductCard({
  item,
  isFavorite,
  onFavorite,
  onOpenDetails,
  onDelete,
  onStatusChange,
  isNew = false,
}: {
  item: Product;
  isFavorite: boolean;
  onFavorite: () => void;
  onOpenDetails: () => void;
  onDelete?: () => void;
  /** Only passed for the seller's own listings — changing status is owner-only. */
  onStatusChange?: (status: ListingStatus) => void;
  isNew?: boolean;
}) {
  const [imageError, setImageError] = useState(false);
  const purchaseMonthLabel = formatPurchaseMonth(item.purchaseMonth);

  return (
    <Card className="card-soft relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/10 group">
      <button
        type="button"
        onClick={onOpenDetails}
        aria-label={`View details for ${item.title}`}
        className="block w-full text-left"
      >
        <div className="relative aspect-video overflow-hidden bg-muted">
          {imageError ? (
            <div className="h-full w-full flex items-center justify-center bg-muted">
              <Package className="size-12 text-muted-foreground opacity-50" />
            </div>
          ) : (
            <img
              src={item.thumbnail ?? item.image}
              alt={`${item.title} – ${item.category}`}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-14 bg-gradient-to-t from-black/25 to-transparent"
          />
          {isNew && (
            <Badge className="absolute top-2 left-2 z-20 border-transparent bg-primary text-[10px] font-semibold text-primary-foreground shadow-xs">
              Just listed
            </Badge>
          )}
          {item.status && item.status !== "available" && (
            <div className="absolute bottom-2 left-2 z-20">
              <ListingStatusBadge status={item.status} />
            </div>
          )}
          {item.status === "sold" && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-background/45">
              <span className="rounded-md bg-slate-700 px-3 py-1 text-sm font-bold tracking-widest text-white uppercase">
                Sold
              </span>
            </div>
          )}
        </div>
        <div className="p-4">
          <div className="mb-2 flex items-center gap-1">
            <Badge
              variant="secondary"
              className="h-5 max-w-full truncate rounded-full border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary"
            >
              <Package className="mr-1 size-3 shrink-0" />
              <span className="truncate">{item.category}</span>
            </Badge>
          </div>
          <h3 className="font-semibold text-foreground leading-snug line-clamp-2">{item.title}</h3>
          <div className="mt-2.5 flex items-start justify-between gap-2">
            <div>
              <div className="text-lg font-extrabold tracking-tight text-primary">{item.price}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{item.location}</div>
              {(item.originalPrice != null || purchaseMonthLabel) && (
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {item.originalPrice != null &&
                    `Original ₹${item.originalPrice.toLocaleString("en-IN")}`}
                  {item.originalPrice != null && purchaseMonthLabel && " · "}
                  {purchaseMonthLabel && `Bought ${purchaseMonthLabel}`}
                </div>
              )}
            </div>
            <div className="text-xs text-muted-foreground">{item.time}</div>
          </div>
          {item.status === "in_progress" && (
            <p className="mt-2 text-xs text-amber-700">Another buyer is interested in this item.</p>
          )}
        </div>
      </button>
      {onStatusChange && (
        <div className="border-t border-input bg-muted/40 px-4 py-2.5">
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Status
            <select
              aria-label={`Status for ${item.title}`}
              value={(item.status as ListingStatus) ?? "available"}
              onChange={(event) => onStatusChange(event.target.value as ListingStatus)}
              className="h-8 flex-1 rounded-lg border border-input bg-background px-2 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {LISTING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {LISTING_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-full bg-background/90 p-1 shadow-sm ring-1 ring-black/5 backdrop-blur dark:ring-white/10">
        {onDelete && (
          <button
            type="button"
            aria-label={`Delete ${item.title}`}
            title="Delete listing"
            onClick={onDelete}
            className="rounded-full p-1.5 text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
          >
            <Trash2 className="size-4" />
          </button>
        )}
        <button
          type="button"
          aria-label={isFavorite ? "Remove from saved items" : "Save item"}
          aria-pressed={isFavorite}
          onClick={onFavorite}
          className="rounded-full p-1.5 text-foreground transition-colors hover:bg-accent hover:text-primary"
        >
          <Heart
            className={cn("size-4", isFavorite ? "fill-primary text-primary" : "text-foreground")}
          />
        </button>
      </div>
    </Card>
  );
}
