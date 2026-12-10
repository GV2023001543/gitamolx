type BrandLogoProps = {
  className?: string;
  size?: "sm" | "md";
  tagline?: boolean;
  taglineText?: string;
};

export function BrandLogo({
  className,
  size = "sm",
  tagline = false,
  taglineText = "Buy · Sell · Reuse on Campus",
}: BrandLogoProps) {
  const logoSize = size === "md" ? "w-[min(44vw,15rem)] sm:w-60" : "w-[min(44vw,13rem)] sm:w-52";

  return (
    <span className={`inline-flex min-w-0 flex-col items-start gap-1 ${className ?? ""}`}>
      <img
        src="/olxbazaar-logo.svg"
        alt=""
        aria-hidden="true"
        width={240}
        height={63}
        className={`h-auto max-w-full shrink-0 ${logoSize}`}
      />
      {tagline && (
        <span className="block truncate text-xs text-muted-foreground">{taglineText}</span>
      )}
    </span>
  );
}
