import { createFileRoute } from "@tanstack/react-router";
import { Index } from "./index";
import { buildBreadcrumbSchema, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/dashboard")({
  head: () =>
    buildPageHead({
      title: "Browse Student Marketplace Listings | OLXBazaar.store",
      description:
        "Browse pre-owned books, laptops, phones, cycles, furniture, and student essentials across GITAM Visakhapatnam, Hyderabad, and Bengaluru on OLXBazaar.store.",
      path: "/dashboard",
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Marketplace", path: "/dashboard" },
        ]),
      ],
    }),
  component: Index,
});
