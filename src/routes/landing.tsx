import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing-page";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/landing")({
  head: () =>
    buildPageHead({
      title: "OLXBazaar.store – GITAM Student Marketplace | Buy & Sell",
      description:
        "Buy and sell pre-owned books, laptops, phones, cycles and more with OLXBazaar.store, the student marketplace connecting buyers and sellers around GITAM campuses.",
      path: "/",
      robots: "noindex,follow",
    }),
  component: LandingPage,
});
