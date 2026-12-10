import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/profile-page";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "My profile | OLX Bazaar" }, { name: "robots", content: "noindex,follow" }],
  }),
  component: ProfilePage,
});
