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
        "flex min-w-[118px] flex-1 flex-col items-center gap-2.5 rounded-xl border px-2 py-4 text-center transition-colors cursor-pointer",
        active
          ? "border-primary bg-primary/5 text-primary"
          : "border-input bg-card text-foreground hover:border-primary/40 hover:text-primary",
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
          active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-5 shrink-0" />
      </span>
      <span className="text-xs font-medium leading-tight">{label}</span>
    </button>
  );
}
