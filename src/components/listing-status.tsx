import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META, type ListingStatus } from "@/lib/gitam";
import { cn } from "@/lib/utils";

export function ListingStatusBadge({
  status,
  className,
}: {
  status: ListingStatus | string | null | undefined;
  className?: string;
}) {
  const meta =
    LISTING_STATUS_META[(status as ListingStatus) ?? "available"] ?? LISTING_STATUS_META.available;
  return <Badge className={cn(meta.badgeClass, className)}>{meta.label}</Badge>;
}
