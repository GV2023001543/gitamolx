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
    <div className="flex flex-col items-center gap-3 p-4 rounded-xl border border-input bg-background text-center">
      <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div>
        <div className="font-semibold text-foreground">{title}</div>
        <div className="text-xs text-muted-foreground leading-none">{subtitle}</div>
      </div>
    </div>
  );
}
