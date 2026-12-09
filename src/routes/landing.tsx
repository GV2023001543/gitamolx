import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing-page";

export const Route = createFileRoute("/landing")({
  head: () => ({
    meta: [
      { title: "OLX Bazaar | GITAM Student Marketplace" },
      {
        name: "description",
        content:
          "Buy and sell pre-owned books, phones, laptops, cycles, and more with students across GITAM campuses.",
      },
      { property: "og:url", content: "https://olxbazaar.store/" },
    ],
    links: [{ rel: "canonical", href: "https://olxbazaar.store/" }],
  }),
  component: LandingPage,
});
