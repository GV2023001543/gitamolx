import { FormEvent, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GITAM_ONLY_ERROR, isGitamEmail } from "@/lib/gitam";
import { ensureMyProfile } from "@/lib/profile";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LogIn } from "lucide-react";

type AuthDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    if (!email || !password) {
      toast.error("Enter both email and password.");
      return;
    }

    if (mode === "signup" && password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (mode === "signup" && !isGitamEmail(email)) {
      toast.error(GITAM_ONLY_ERROR);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await ensureMyProfile();
        toast.success("Signed in successfully.");
        onOpenChange(false);
      } else {
        const signUpOptions = name
          ? { emailRedirectTo: `${window.location.origin}/`, data: { full_name: name } }
          : { emailRedirectTo: `${window.location.origin}/` };
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: signUpOptions,
        });
        if (error) throw error;

        if (data.session) {
          toast.success("Account created and signed in.");
          onOpenChange(false);
        } else {
          toast.success("Check your email to confirm your account.");
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Authentication failed. Please try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "signin" ? "Sign in" : "Create account"}</DialogTitle>
          <DialogDescription>
            {mode === "signin"
              ? "Sign in to list and save items."
              : "Create an account to join the campus marketplace. GITAM email only (@student.gitam.edu / @gitam.in) — you will complete your phone number and roll number on your profile before listing."}
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <Label className="grid gap-1 text-sm font-medium">
              Full name
              <Input name="name" autoComplete="name" placeholder="Your name" />
            </Label>
          )}
          <Label className="grid gap-1 text-sm font-medium">
            Email
            <Input
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </Label>
          <Label className="grid gap-1 text-sm font-medium">
            Password
            <Input
              name="password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={mode === "signup" ? 8 : undefined}
              placeholder="••••••••"
              required
            />
          </Label>

          <DialogFooter className="mt-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMode((current) => (current === "signin" ? "signup" : "signin"))}
            >
              {mode === "signin" ? "Create an account" : "Already have an account?"}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogIn className="size-4" />
              )}
              {mode === "signin" ? "Sign in" : "Sign up"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
