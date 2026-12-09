import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";

export const Route = createFileRoute("/signin")({
  head: () => ({
    meta: [{ title: "Sign in | OLX Bazaar" }, { name: "robots", content: "noindex,follow" }],
  }),
  component: () => <AuthPage mode="signin" />,
});
