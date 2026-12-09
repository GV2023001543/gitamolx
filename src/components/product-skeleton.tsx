export function ProductSkeleton() {
  return (
    <div className="rounded-xl border border-input bg-background overflow-hidden">
      <div className="aspect-video bg-muted animate-pulse" />
      <div className="p-3">
        <div className="h-4 bg-muted rounded w-3/4 animate-pulse mb-2" />
        <div className="h-4 bg-muted rounded w-1/2 animate-pulse" />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="h-4 bg-muted rounded w-1/3 animate-pulse" />
          <div className="h-4 bg-muted rounded w-1/4 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
