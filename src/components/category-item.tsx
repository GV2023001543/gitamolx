import type { LucideIcon } from "lucide-react";

export function CategoryItem({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-2 px-3 py-4 rounded-xl border border-input bg-background hover:bg-accent hover:text-primary transition-colors cursor-pointer group"
    >
      <Icon className="size-6 shrink-0 group-hover:text-primary transition-colors" />
      <span className="text-xs font-medium text-center leading-none">{label}</span>
    </button>
  );
}
