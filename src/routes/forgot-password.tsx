import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/components/forgot-password-page";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot password | OLX Bazaar" },
      { name: "robots", content: "noindex,follow" },
    ],
  }),
  component: () => <ForgotPasswordPage />,
});
