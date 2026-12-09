import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create an account | OLX Bazaar" },
      { name: "robots", content: "noindex,follow" },
    ],
  }),
  component: () => <AuthPage mode="signup" />,
});
