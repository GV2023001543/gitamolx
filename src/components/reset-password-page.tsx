import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Supabase parses the #access_token=...&type=recovery hash from the
  // email link and creates a recovery session, firing PASSWORD_RECOVERY.
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (data.session) {
        setReady(true);
        setChecking(false);
      }
    };

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
        setChecking(false);
      }
    });

    void checkSession();
    // Give the client a moment to parse the recovery hash from the URL.
    const timer = setTimeout(() => {
      if (mounted) setChecking(false);
    }, 1500);

    return () => {
      mounted = false;
      clearTimeout(timer);
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Your password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
      toast.success("Your password has been reset.");
      // Sign out the recovery session so the user signs in fresh
      // with the new password.
      await supabase.auth.signOut();
      await navigate({ to: "/signin" });
    } catch (error) {
      console.error("Could not reset password:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not reset password. Please try again.",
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
          to="/signin"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-violet-700"
        >
          <ArrowLeft className="size-4" />
          Back to sign in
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
              </div>
              <p className="text-xs text-white/60">A student marketplace by OLX Bazaar</p>
            </div>
          </section>

          <section className="flex items-center justify-center px-5 py-10 sm:px-12 sm:py-14">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <p className="text-sm font-semibold text-violet-700">Reset your password</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Choose a new password
                </h1>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Enter a new password for your OLX Bazaar account.
                </p>
              </div>

              {checking ? (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <Loader2 className="size-4 animate-spin" />
                  Checking your reset link…
                </div>
              ) : !ready ? (
                <div
                  role="status"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
                >
                  <p className="font-semibold">This reset link is invalid or has expired.</p>
                  <p className="mt-1">
                    Reset links expire in 1 hour and can only be used once. Request a new one
                    below.
                  </p>
                  <p className="mt-3">
                    <Link
                      to="/forgot-password"
                      className="font-semibold text-violet-700 underline-offset-4 hover:underline"
                    >
                      Request a new reset link →
                    </Link>
                  </p>
                </div>
              ) : done ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
                  <p>
                    Your password has been reset. You can now sign in with your new password.
                  </p>
                </div>
              ) : (
                <form className="space-y-5" onSubmit={handleSubmit}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="reset-password">New password</Label>
                      <span className="text-xs text-slate-500">At least 8 characters</span>
                    </div>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="reset-password"
                        name="password"
                        type={passwordVisible ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Enter your new password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        minLength={8}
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

                  <div className="space-y-2">
                    <Label htmlFor="reset-confirm">Confirm new password</Label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="reset-confirm"
                        name="confirmPassword"
                        type={confirmVisible ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Confirm your new password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        minLength={8}
                        required
                        className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-12"
                      />
                      <button
                        type="button"
                        aria-label={confirmVisible ? "Hide password" : "Show password"}
                        onClick={() => setConfirmVisible((visible) => !visible)}
                        className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                      >
                        {confirmVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-12 w-full rounded-xl bg-violet-700 text-base font-semibold text-white shadow-sm transition hover:bg-violet-800"
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        Reset password
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
