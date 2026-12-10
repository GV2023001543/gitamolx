import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import {
  buildBreadcrumbSchema,
  buildCanonicalUrl,
  buildOrganizationSchema,
  buildPageHead,
  buildProductSchema,
  buildWebSiteSchema,
  MARKETPLACE_CATEGORIES,
} from "@/lib/seo";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each(["/", "/about", "/dashboard", "/profile", "/category/books-notes", "/listings/sample-id"])(
    "matches a page for %s instead of falling back to not found",
    (path) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

      const matches = router.matchRoutes(path);

      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    },
  );
});

describe("SEO helpers", () => {
  it("builds canonical URLs on https://olxbazaar.store", () => {
    expect(buildCanonicalUrl("/")).toBe("https://olxbazaar.store/");
    expect(buildCanonicalUrl("/about")).toBe("https://olxbazaar.store/about");
    expect(buildCanonicalUrl("category/books-notes")).toBe(
      "https://olxbazaar.store/category/books-notes",
    );
  });

  it("builds valid page head metadata and JSON-LD scripts", () => {
    const head = buildPageHead({
      title: "About OLXBazaar.store | Created by TeamDino",
      description: "About page description",
      path: "/about",
      jsonLd: [
        buildOrganizationSchema(),
        buildWebSiteSchema(),
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
        buildProductSchema({
          id: "abc-123",
          title: "Test Book",
          image: "/images/books.jpg",
          price: 500,
          category: "Books & Notes",
        }),
      ],
    });

    expect(head.links).toEqual([{ rel: "canonical", href: "https://olxbazaar.store/about" }]);
    expect(head.scripts).toHaveLength(4);
    for (const script of head.scripts) {
      expect(script.type).toBe("application/ld+json");
      expect(() => JSON.parse(script.children)).not.toThrow();
    }
    expect(MARKETPLACE_CATEGORIES.length).toBeGreaterThan(0);
  });
});
