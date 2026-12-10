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
        "flex flex-col items-center gap-2.5 rounded-xl border px-3 py-4 transition-all cursor-pointer group",
        active
          ? "border-primary bg-primary/10 text-primary shadow-xs"
          : "border-input bg-background hover:border-primary/40 hover:bg-accent hover:text-primary",
      )}
    >
      <Icon
        className={cn(
          "size-6 shrink-0 transition-colors",
          active ? "text-primary" : "group-hover:text-primary",
        )}
      />
      <span className="text-center text-xs font-medium leading-tight">{label}</span>
    </button>
  );
}
