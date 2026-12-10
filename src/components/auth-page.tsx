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
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const isSignUp = mode === "signup";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || (isSignUp && !name.trim())) {
      toast.error("Please complete all required fields.");
      return;
    }
    if (isSignUp && password.length < 8) {
      toast.error("Your password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    setConfirmationSent(false);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: name.trim() },
          },
        });
        if (error) throw error;

        if (data.session) {
          toast.success("Your account is ready.");
          await navigate({ to: "/dashboard" });
        } else {
          setConfirmationSent(true);
          toast.success("Check your email to confirm your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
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
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {isSignUp
                    ? "Join the GITAM community marketplace and get started."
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
                  <Label htmlFor="auth-email">Email address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="auth-email"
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
