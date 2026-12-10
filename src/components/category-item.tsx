import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CategoryItem({
  icon: Icon,
  label,
  active = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-card text-foreground hover:border-primary/40 hover:text-primary",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0",
          active ? "text-primary-foreground" : "text-muted-foreground",
        )}
      />
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
