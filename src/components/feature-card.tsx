import type { LucideIcon } from "lucide-react";

export function FeatureCard({
  Icon,
  title,
  subtitle,
}: {
  Icon: LucideIcon;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="card-soft flex items-center gap-3.5 rounded-2xl border border-input bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#6B20EA] to-[#8B35FF] text-white shadow-sm shadow-primary/30">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</div>
      </div>
    </div>
  );
}
