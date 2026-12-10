import { useState } from "react";
import { Card } from "@/components/ui/card";
import { FlaticonIcon } from "@/components/flaticon-icon";
import { Package, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LISTING_STATUSES, LISTING_STATUS_META, type ListingStatus } from "@/lib/gitam";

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

/** Solid status badge colours for the card image (no gradients). */
const STATUS_BADGE_CLASS: Record<string, string> = {
  available: "bg-emerald-600 text-white",
  in_progress: "bg-amber-500 text-white",
  sold: "bg-red-600 text-white",
  unavailable: "bg-slate-500 text-white",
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
}: {
  item: Product;
  isFavorite: boolean;
  onFavorite: () => void;
  onOpenDetails: () => void;
  onDelete?: () => void;
  /** Only passed for the seller's own listings — changing status is owner-only. */
  onStatusChange?: (status: ListingStatus) => void;
}) {
  const [imageError, setImageError] = useState(false);
  const purchaseMonthLabel = formatPurchaseMonth(item.purchaseMonth);
  const status = (item.status as ListingStatus) ?? "available";

  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-sm group">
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
          <span
            className={cn(
              "absolute top-2.5 left-2.5 z-20 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              STATUS_BADGE_CLASS[status] ?? STATUS_BADGE_CLASS["available"],
            )}
          >
            {LISTING_STATUS_META[status]?.label ?? "Available"}
          </span>
        </div>
        <div className="p-4">
          <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Package className="size-3.5 shrink-0" />
            <span className="truncate">{item.category}</span>
          </div>
          <h3 className="font-semibold text-foreground leading-snug line-clamp-2">{item.title}</h3>
          <div className="mt-2.5 flex items-start justify-between gap-2">
            <div>
              <div className="text-lg font-bold tracking-tight text-primary">{item.price}</div>
              <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <FlaticonIcon name="pin" size={12} />
                {item.location}
              </div>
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
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-2">
        {onDelete && (
          <button
            type="button"
            aria-label={`Delete ${item.title}`}
            title="Delete listing"
            onClick={onDelete}
            className="rounded-full border border-input bg-background p-2 text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
          >
            <Trash2 className="size-4" />
          </button>
        )}
        <button
          type="button"
          aria-label={isFavorite ? "Remove from saved items" : "Save item"}
          aria-pressed={isFavorite}
          onClick={onFavorite}
          className="rounded-full border border-input bg-background p-2 text-foreground transition-colors hover:bg-accent hover:text-primary"
        >
          <FlaticonIcon name="love" size={16} tone={isFavorite ? "primary" : "default"} />
        </button>
      </div>
    </Card>
  );
}
