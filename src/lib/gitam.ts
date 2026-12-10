// GITAM-only registration, profile validation and listing-status helpers.
// Single source of truth for the rules that are also enforced in Supabase
// (see drizzle/migrations/0006_gitam_only_profiles_and_listing_status.sql).
// Frontend checks here are for UX only — never trust them alone.

export const ALLOWED_GITAM_DOMAINS = ["student.gitam.edu", "gitam.in"] as const;

export const GITAM_ONLY_ERROR = "Only GITAM email addresses are allowed to register.";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isGitamEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  const at = normalized.lastIndexOf("@");
  if (at <= 0) return false;
  const domain = normalized.slice(at + 1);
  return (ALLOWED_GITAM_DOMAINS as readonly string[]).includes(domain);
}

/** Strip spaces/dashes and a leading +91 / 91 / 0, returning a 10-digit number or null. */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  let ten = digits;
  if (digits.length === 12 && digits.startsWith("91")) ten = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) ten = digits.slice(1);
  return /^[6-9][0-9]{9}$/.test(ten) ? ten : null;
}

export function isValidIndianPhone(raw: string): boolean {
  return normalizeIndianPhone(raw) !== null;
}

export const PHONE_ERROR =
  "Enter a valid Indian 10-digit mobile number starting with 6, 7, 8 or 9.";

export function validateRollNumber(raw: string): string | null {
  const value = raw.trim();
  if (value.length < 2 || value.length > 64) {
    return "Enter a valid roll number (2–64 characters).";
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9 _/-]*$/.test(value)) {
    return "Roll number may only contain letters, numbers, spaces, hyphens, underscores and slashes.";
  }
  return null;
}

export type ListingStatus = "available" | "in_progress" | "sold" | "unavailable";

export const LISTING_STATUSES: ListingStatus[] = [
  "available",
  "in_progress",
  "sold",
  "unavailable",
];

export function isListingStatus(value: unknown): value is ListingStatus {
  return typeof value === "string" && (LISTING_STATUSES as readonly string[]).includes(value);
}

export const LISTING_STATUS_META: Record<
  ListingStatus,
  { label: string; badgeClass: string; description: string; purchasable: boolean }
> = {
  available: {
    label: "Available",
    badgeClass: "bg-emerald-600 text-white border-transparent",
    description: "Available for purchase.",
    purchasable: true,
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-amber-500 text-white border-transparent",
    description: "Another buyer is discussing this item.",
    purchasable: true,
  },
  sold: {
    label: "Sold",
    badgeClass: "bg-slate-600 text-white border-transparent",
    description: "This item has been sold.",
    purchasable: false,
  },
  unavailable: {
    label: "Unavailable",
    badgeClass: "bg-slate-400 text-white border-transparent",
    description: "The seller is not selling this item right now.",
    purchasable: false,
  },
};

export type SellerProfile = {
  id: string;
  full_name: string | null;
  display_name: string;
  email: string | null;
  phone_number: string | null;
  roll_number: string | null;
  avatar_url: string | null;
  updated_at: string;
  created_at?: string | null;
};

export function profileDisplayName(
  profile: Pick<SellerProfile, "full_name" | "display_name">,
): string {
  return (profile.full_name ?? "").trim() || profile.display_name;
}

/** A profile is complete when it has a name, a valid Indian phone and a roll number. */
export function isProfileComplete(
  profile: Pick<
    SellerProfile,
    "full_name" | "display_name" | "phone_number" | "roll_number"
  > | null,
): boolean {
  if (!profile) return false;
  return (
    profileDisplayName(profile).length > 0 &&
    !!profile.phone_number &&
    isValidIndianPhone(profile.phone_number) &&
    validateRollNumber(profile.roll_number ?? "") === null
  );
}
