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
    <div className="flex items-center gap-3.5 rounded-xl border border-input bg-background/90 p-3.5 shadow-xs backdrop-blur-sm lg:flex-col lg:items-center lg:p-4 lg:text-center">
      <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</div>
      </div>
    </div>
  );
}
