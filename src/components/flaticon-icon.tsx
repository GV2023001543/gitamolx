import { cn } from "@/lib/utils";

/**
 * Flaticon icon (Md. Nuruddin, Outline style) rendered from Flaticon's CDN.
 *
 * The icons are decorative — every button, tile, and link that uses one keeps
 * its text label — so the image has an empty alt and is hidden from assistive
 * technology. No new dependency.
 *
 * The 512px PNGs are loaded from cdn-icons-png.flaticon.com rather than
 * bundled locally: every CDN URL below was verified byte-identical to the
 * downloaded file (same SHA-256). The per-icon record (author, Flaticon page
 * URL, pack, license) is in public/icons/flaticon/ATTRIBUTION.md.
 *
 * Tones (the PNGs are black line art, so a CSS filter recolors them; the
 * filter values live in src/styles.css):
 * - "default": black in light mode, inverted to white in dark mode
 *   (dark:invert), so the icon stays visible on dark surfaces.
 * - "white": pure white, for icons on violet or emerald surfaces.
 * - "primary": the brand violet (#6B20EA in light mode, #8B35FF in dark
 *   mode). The filter chain is computed to turn black into exactly that
 *   color.
 *
 * Attribution: see public/icons/flaticon/ATTRIBUTION.md. The visible credit
 * line ("Icons by Md. Nuruddin from Flaticon") is in the dashboard footer
 * (src/routes/index.tsx) and the sidebar footer (src/components/sidebar.tsx).
 */
export type FlaticonIconName =
  | "basket"
  | "bell"
  | "book"
  | "box"
  | "building"
  | "chat"
  | "check"
  | "clock"
  | "envelope"
  | "fashion"
  | "filter"
  | "grid-layers"
  | "image"
  | "laptop"
  | "list"
  | "love"
  | "music"
  | "people"
  | "phone"
  | "pin"
  | "plus"
  | "search";

export type FlaticonIconTone = "default" | "white" | "primary";

/** Flaticon icon id per file name (used to build the CDN URL). */
const FLATICON_ID: Record<FlaticonIconName, number> = {
  basket: 14503608,
  bell: 14503669,
  book: 14503647,
  box: 14503598,
  building: 14503317,
  chat: 14502901,
  check: 14503652,
  clock: 14505234,
  envelope: 14503643,
  fashion: 14503585,
  filter: 14502461,
  "grid-layers": 14505308,
  image: 14503040,
  laptop: 14505322,
  list: 14503472,
  love: 14505336,
  music: 14503619,
  people: 14503679,
  phone: 14505037,
  pin: 14505297,
  plus: 14503728,
  search: 14503655,
};

const TONE_CLASS: Record<FlaticonIconTone, string> = {
  default: "dark:invert",
  white: "flaticon-tone-white",
  primary: "flaticon-tone-primary",
};

export function FlaticonIcon({
  name,
  size = 20,
  tone = "default",
  className,
}: {
  /** Flaticon icon name (see FLATICON_ID for its CDN file). */
  name: FlaticonIconName;
  /** Rendered size in px (the source PNGs are 512px). */
  size?: number;
  tone?: FlaticonIconTone;
  className?: string;
}) {
  const iconId = FLATICON_ID[name];
  return (
    <img
      src={`https://cdn-icons-png.flaticon.com/512/${String(iconId).slice(0, 5)}/${iconId}.png`}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size}
      height={size}
      className={cn("shrink-0 select-none", TONE_CLASS[tone], className)}
      style={{ width: size, height: size }}
    />
  );
}
