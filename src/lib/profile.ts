import { supabase } from "@/integrations/supabase/client";
import {
  isGitamEmail,
  isProfileComplete,
  normalizeIndianPhone,
  validateRollNumber,
  type SellerProfile,
} from "@/lib/gitam";

export type { SellerProfile };
export { isProfileComplete };

/**
 * Create / refresh the signed-in user's profile from their Supabase Auth
 * metadata. The server-side RPC (upsert_my_profile, migration 0006) is the
 * authority: it takes the email from the auth JWT — never from the client —
 * rejects non-GITAM emails, validates the Indian phone number and roll
 * number, and writes full_name / display_name / phone / roll in one step.
 * Safe to call on every sign-in; it is idempotent.
 */
export async function ensureMyProfile(): Promise<SellerProfile | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;
  const user = userData.user;
  const meta = user.user_metadata ?? {};
  const fullName = String(meta["full_name"] ?? meta["name"] ?? "").trim();
  const phone = normalizeIndianPhone(String(meta["phone_number"] ?? ""));
  const roll = String(meta["roll_number"] ?? "").trim();
  if (!fullName || !phone || validateRollNumber(roll) !== null) return null;
  if (!isGitamEmail(user.email ?? "")) return null;

  const { data, error } = await supabase.rpc("upsert_my_profile", {
    p_full_name: fullName,
    p_phone_number: phone,
    p_roll_number: roll,
  });
  if (error) {
    console.error("Could not save your GITAM profile:", error);
    return null;
  }
  return (data?.[0] as SellerProfile | undefined) ?? null;
}

export async function fetchMyProfile(): Promise<SellerProfile | null> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id,full_name,display_name,email,phone_number,roll_number,avatar_url,updated_at,created_at",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.error("Could not load your profile:", error);
    return null;
  }
  return (data as SellerProfile | null) ?? null;
}

/** Update only the signed-in user's own profile. Email is never sent here — it is read-only. */
export async function updateMyProfile(input: {
  full_name: string;
  phone_number: string;
  roll_number: string;
}): Promise<{ ok: boolean; error?: string }> {
  const phone = normalizeIndianPhone(input.phone_number);
  if (!phone) return { ok: false, error: "Enter a valid Indian 10-digit mobile number." };
  const rollError = validateRollNumber(input.roll_number);
  if (rollError) return { ok: false, error: rollError };
  if (!input.full_name.trim()) return { ok: false, error: "Enter your full name." };

  const { error } = await supabase.rpc("upsert_my_profile", {
    p_full_name: input.full_name.trim(),
    p_phone_number: phone,
    p_roll_number: input.roll_number.trim(),
  });
  if (error) {
    console.error("Could not update your profile:", error);
    return { ok: false, error: error.message || "Could not update your profile." };
  }
  return { ok: true };
}
