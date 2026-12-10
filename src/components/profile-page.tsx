import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isGitamEmail, isProfileComplete, PHONE_ERROR } from "@/lib/gitam";
import { fetchMyProfile, updateMyProfile, type SellerProfile } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";

export function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [email, setEmail] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [roll, setRoll] = useState("");
  const [rollUnlocked, setRollUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        await navigate({ to: "/signin" });
        return;
      }
      if (!active) return;
      setEmail(user.email ?? "");
      setEmailVerified(!!user.email_confirmed_at);
      const existing = await fetchMyProfile();
      if (!active) return;
      setProfile(existing);
      setFullName(
        existing?.full_name ??
          String(user.user_metadata?.["full_name"] ?? user.user_metadata?.["name"] ?? ""),
      );
      setPhone(existing?.phone_number ?? String(user.user_metadata?.["phone_number"] ?? ""));
      setRoll(existing?.roll_number ?? String(user.user_metadata?.["roll_number"] ?? ""));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [navigate]);

  const complete = isProfileComplete(profile);
  const gitamEmail = isGitamEmail(email);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!gitamEmail) {
      toast.error(
        "This account does not use a GITAM email address. Existing non-GITAM accounts can sign in and browse, but cannot create new listings. Please register with a @student.gitam.edu or @gitam.in email.",
      );
      return;
    }
    setSaving(true);
    const result = await updateMyProfile({
      full_name: fullName,
      phone_number: phone,
      roll_number: roll,
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error ?? PHONE_ERROR);
      return;
    }
    toast.success("Profile saved.");
    setRollUnlocked(false);
    const refreshed = await fetchMyProfile();
    setProfile(refreshed);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f6fb]">
        <Loader2 className="size-6 animate-spin text-violet-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f6fb] text-slate-950">
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-violet-700"
        >
          <ArrowLeft className="size-4" /> Back to marketplace
        </Link>
        <div className="mt-6 rounded-[2rem] bg-white p-6 shadow-[0_24px_80px_-36px_rgba(47,32,90,0.28)] sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
            GITAM Community Only
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">My profile</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Your name, GITAM email, phone number and roll number appear on every listing you
            publish, so buyers can contact you. Complete your profile before you can list an item.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${emailVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
            >
              <BadgeCheck className="size-3.5" />
              {emailVerified ? "Email verified" : "Email not verified yet — check your inbox"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${complete ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
            >
              <ShieldCheck className="size-3.5" />
              {complete
                ? "Profile complete — you can list items"
                : "Profile incomplete — listing is blocked until this is complete"}
            </span>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={100}
                className="h-12 rounded-xl px-4"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">GITAM email address</Label>
              <Input
                id="profile-email"
                value={email}
                disabled
                className="h-12 rounded-xl bg-slate-50 px-4"
              />
              <p className="text-xs text-slate-500">
                Email cannot be changed here. It is set by your GITAM account sign-in.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                maxLength={15}
                placeholder="98765 43210"
                className="h-12 rounded-xl px-4"
              />
              <p className="text-xs text-slate-500">Indian 10-digit mobile number.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="profile-roll">Roll number</Label>
                {!rollUnlocked && (
                  <button
                    type="button"
                    onClick={() => setRollUnlocked(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline"
                  >
                    <Lock className="size-3.5" /> Change roll number
                  </button>
                )}
              </div>
              <Input
                id="profile-roll"
                value={roll}
                disabled={!rollUnlocked && !!profile?.roll_number}
                onChange={(e) => setRoll(e.target.value)}
                required
                maxLength={64}
                className="h-12 rounded-xl px-4"
              />
              <p className="text-xs text-slate-500">
                Roll number is locked after it is saved, to protect it from unauthorised changes.
                Only you can change it, from this page.
              </p>
            </div>
            <Button
              type="submit"
              disabled={saving}
              className="h-12 w-full rounded-xl bg-violet-700 text-base font-semibold hover:bg-violet-800"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : "Save profile"}
            </Button>
          </form>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
