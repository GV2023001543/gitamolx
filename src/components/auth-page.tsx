import { FormEvent, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  GITAM_ONLY_ERROR,
  isGitamEmail,
  normalizeEmail,
  normalizeIndianPhone,
  PHONE_ERROR,
  validateRollNumber,
} from "@/lib/gitam";
import { ensureMyProfile } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";

type AuthPageProps = {
  mode: "signin" | "signup";
};

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const isSignUp = mode === "signup";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !password || (isSignUp && !name.trim())) {
      toast.error("Please complete all required fields.");
      return;
    }
    if (isSignUp) {
      // Frontend check only — the GITAM domain is also enforced server-side
      // in upsert_my_profile() and (optionally) the validate-gitam-email
      // Auth hook, so a non-GITAM account can never complete a profile.
      if (!isGitamEmail(normalizedEmail)) {
        toast.error(GITAM_ONLY_ERROR);
        return;
      }
      const normalizedPhone = normalizeIndianPhone(phone);
      if (!normalizedPhone) {
        toast.error(PHONE_ERROR);
        return;
      }
      const rollError = validateRollNumber(rollNumber);
      if (rollError) {
        toast.error(rollError);
        return;
      }
      if (password.length < 8) {
        toast.error("Your password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
      if (!consent) {
        toast.error(
          "Please confirm that your name, GITAM email, phone number and roll number will be visible on your public listings.",
        );
        return;
      }
    }

    setSubmitting(true);
    setConfirmationSent(false);
    try {
      if (isSignUp) {
        const normalizedPhone = normalizeIndianPhone(phone) ?? "";
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              full_name: name.trim(),
              phone_number: normalizedPhone,
              roll_number: rollNumber.trim(),
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          // Email confirmation is off (or already confirmed): save the
          // profile now via the server-validated RPC before listing.
          const profile = await ensureMyProfile();
          if (profile) {
            toast.success("Your account is ready.");
            await navigate({ to: "/dashboard" });
          } else {
            toast.success("Your account is ready. Please complete your profile.");
            await navigate({ to: "/profile" });
          }
        } else {
          // Email confirmation is on: the profile is created from the auth
          // metadata on first sign-in (see ensureMyProfile in sign-in
          // below). The user must verify before accessing signed-in features.
          setConfirmationSent(true);
          toast.success("Check your GITAM email to confirm your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        // Best-effort: create the profile from signup metadata if this is
        // the first sign-in after email verification. Existing accounts
        // without a GITAM email simply keep working without a new profile.
        await ensureMyProfile();
        toast.success("Signed in successfully.");
        await navigate({ to: "/dashboard" });
      }
    } catch (error) {
      console.error(`Could not ${isSignUp ? "create account" : "sign in"}:`, error);
      toast.error(
        error instanceof Error ? error.message : "Authentication failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f6fb] text-slate-950">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-2.5" aria-label="OLX Bazaar home">
          <span className="grid size-10 place-items-center rounded-xl bg-violet-700 text-white shadow-sm">
            <ShoppingBag className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">OLX Bazaar</span>
        </Link>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-violet-700"
        >
          <ArrowLeft className="size-4" />
          Explore marketplace
        </Link>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-8 sm:pb-14">
        <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_80px_-36px_rgba(47,32,90,0.28)] lg:min-h-[680px] lg:grid-cols-[0.95fr_1.05fr]">
          <section className="relative hidden min-h-[680px] overflow-hidden bg-violet-950 lg:block">
            <img
              src="/images/campus.jpg"
              alt="Students meeting on a university campus"
              className="absolute inset-0 size-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-violet-950/90 via-violet-950/65 to-slate-950/70" />
            <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
              <span className="w-fit rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-100 backdrop-blur">
                Made for campus life
              </span>
              <div className="max-w-lg pb-2">
                <p className="mb-4 text-sm font-semibold text-violet-200">
                  Buy nearby. Sell simply. Reuse more.
                </p>
                <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
                  Good finds, right around campus.
                </h2>
                <p className="mt-5 max-w-md text-base leading-7 text-violet-100/85">
                  Find the things you need from fellow GITAM students, or give your pre-loved
                  essentials a new home.
                </p>
                <div className="mt-8 flex flex-wrap gap-2">
                  {["Visakhapatnam", "Hyderabad", "Bengaluru"].map((campus) => (
                    <span
                      key={campus}
                      className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90"
                    >
                      GITAM {campus}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-xs text-white/60">A student marketplace by OLX Bazaar</p>
            </div>
          </section>

          <section className="flex items-center justify-center px-5 py-10 sm:px-12 sm:py-14">
            <div className="w-full max-w-md">
              <Link
                to="/"
                className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700 lg:hidden"
              >
                <ArrowLeft className="size-4" />
                Back to OLX Bazaar
              </Link>
              <div className="mb-8">
                <p className="text-sm font-semibold text-violet-700">
                  {isSignUp ? "Your campus, connected" : "Welcome back"}
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  {isSignUp ? "Create your account" : "Sign in to OLX Bazaar"}
                </h1>
                {isSignUp && (
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
                    GITAM Community Only
                  </span>
                )}
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {isSignUp
                    ? "Registration is restricted to GITAM students and staff. Use your @student.gitam.edu or @gitam.in email address — other email providers are not accepted."
                    : "Pick up where you left off in your campus marketplace."}
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                {isSignUp && (
                  <div className="space-y-2">
                    <Label htmlFor="auth-name">Full name</Label>
                    <Input
                      id="auth-name"
                      name="name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      maxLength={100}
                      className="h-12 rounded-xl border-slate-200 bg-white px-4"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="auth-email">
                    {isSignUp ? "GITAM email address" : "Email address"}
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="auth-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@student.gitam.edu"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-4"
                    />
                  </div>
                  {isSignUp && (
                    <p className="text-xs text-slate-500">
                      Only @student.gitam.edu and @gitam.in addresses can register.
                    </p>
                  )}
                </div>

                {isSignUp && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="auth-phone">Phone number</Label>
                      <Input
                        id="auth-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="98765 43210"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        required
                        maxLength={15}
                        className="h-12 rounded-xl border-slate-200 bg-white px-4"
                      />
                      <p className="text-xs text-slate-500">
                        Indian 10-digit mobile number. Shown to buyers on your listings.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="auth-roll">Roll number</Label>
                      <Input
                        id="auth-roll"
                        name="rollNumber"
                        autoComplete="off"
                        placeholder="Your GITAM roll number"
                        value={rollNumber}
                        onChange={(event) => setRollNumber(event.target.value)}
                        required
                        maxLength={64}
                        className="h-12 rounded-xl border-slate-200 bg-white px-4"
                      />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auth-password">Password</Label>
                    {isSignUp ? (
                      <span className="text-xs text-slate-500">At least 8 characters</span>
                    ) : (
                      <Link
                        to="/forgot-password"
                        className="text-xs font-semibold text-violet-700 underline-offset-4 hover:underline"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="auth-password"
                      name="password"
                      type={passwordVisible ? "text" : "password"}
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={isSignUp ? 8 : undefined}
                      required
                      className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-12"
                    />
                    <button
                      type="button"
                      aria-label={passwordVisible ? "Hide password" : "Show password"}
                      onClick={() => setPasswordVisible((visible) => !visible)}
                      className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                    >
                      {passwordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {isSignUp && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="auth-confirm-password">Confirm password</Label>
                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="auth-confirm-password"
                          name="confirmPassword"
                          type={passwordVisible ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={(event) => setConfirmPassword(event.target.value)}
                          required
                          className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-4"
                        />
                      </div>
                    </div>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                        className="mt-1 size-4 accent-violet-700"
                      />
                      <span>
                        I understand my name, GITAM email, phone number and roll number will be
                        visible to signed-in users on my public product listings.
                      </span>
                    </label>
                  </>
                )}

                {confirmationSent && (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <p>
                      Confirmation email sent to <strong>{email.trim()}</strong>. Confirm your email
                      to finish creating your account.
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-xl bg-violet-700 text-base font-semibold text-white shadow-sm transition hover:bg-violet-800"
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      {isSignUp ? "Create account" : "Sign in"}
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-slate-600">
                {isSignUp ? "Already have an account?" : "New to OLX Bazaar?"}{" "}
                <Link
                  to={isSignUp ? "/signin" : "/signup"}
                  className="font-semibold text-violet-700 underline-offset-4 hover:underline"
                >
                  {isSignUp ? "Sign in" : "Create an account"}
                </Link>
              </p>
              <Link
                to="/dashboard"
                className="mx-auto mt-5 flex w-fit items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-violet-700"
              >
                Browse without an account
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
