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
        "flex flex-col items-center gap-2.5 rounded-2xl border px-3 py-4 transition-all duration-200 cursor-pointer group hover:-translate-y-0.5",
        active
          ? "border-transparent bg-gradient-to-br from-[#6B20EA] to-[#8B35FF] text-white shadow-lg shadow-primary/30"
          : "border-input bg-card hover:border-primary/40 hover:bg-accent hover:text-primary hover:shadow-sm",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl transition-colors",
          active ? "bg-white/20 text-white" : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-5 shrink-0" />
      </span>
      <span className="text-center text-xs font-semibold leading-tight">{label}</span>
    </button>
  );
}
