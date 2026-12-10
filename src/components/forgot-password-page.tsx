import { FormEvent, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setEmailSent(true);
      toast.success("Password reset email sent.");
    } catch (error) {
      console.error("Could not send password reset email:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not send reset email. Please try again.",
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
              </div>
              <p className="text-xs text-white/60">A student marketplace by OLX Bazaar</p>
            </div>
          </section>

          <section className="flex items-center justify-center px-5 py-10 sm:px-12 sm:py-14">
            <div className="w-full max-w-md">
              <Link
                to="/signin"
                className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
              >
                <ArrowLeft className="size-4" />
                Back to sign in
              </Link>
              <div className="mb-8">
                <p className="text-sm font-semibold text-violet-700">Reset your password</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Forgot your password?
                </h1>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Enter the email you signed up with and we&apos;ll send you a link to reset your
                  password.
                </p>
              </div>

              {emailSent ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Check your inbox</p>
                    <p className="mt-1 leading-6">
                      If an account exists for <strong>{email.trim()}</strong>, a password reset
                      link is on its way. It expires in 1 hour — check spam if you don&apos;t see
                      it.
                    </p>
                    <p className="mt-3">
                      <button
                        type="button"
                        onClick={() => setEmailSent(false)}
                        className="font-semibold text-violet-700 underline-offset-4 hover:underline"
                      >
                        Send it again
                      </button>{" "}
                      or{" "}
                      <Link
                        to="/signin"
                        className="font-semibold text-violet-700 underline-offset-4 hover:underline"
                      >
                        Back to sign in
                      </Link>
                    </p>
                  </div>
                </div>
              ) : (
                <form className="space-y-5" onSubmit={handleSubmit}>
                  <div className="space-y-2">
                    <Label htmlFor="forgot-email">Email address</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="forgot-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-4"
                      />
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
                        Send reset link
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </Button>
                </form>
              )}

              <p className="mt-7 text-center text-sm text-slate-600">
                Remembered your password?{" "}
                <Link
                  to="/signin"
                  className="font-semibold text-violet-700 underline-offset-4 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
