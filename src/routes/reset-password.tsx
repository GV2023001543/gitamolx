import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/reset-password-page";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password | OLX Bazaar" },
      { name: "robots", content: "noindex,follow" },
    ],
  }),
  component: () => <ResetPasswordPage />,
});
