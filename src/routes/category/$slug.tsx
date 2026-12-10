import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, Package } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getPublicListingsByCategory } from "@/lib/public-listings";
import { ListingStatusBadge } from "@/components/listing-status";
import {
  buildBreadcrumbSchema,
  buildPageHead,
  getCategoryBySlug,
  MARKETPLACE_CATEGORIES,
} from "@/lib/seo";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ params }) => {
    const category = getCategoryBySlug(params.slug);
    if (!category) {
      return { category: null, listings: [] };
    }
    const listings = await getPublicListingsByCategory({ data: category.label });
    return { category, listings };
  },
  head: ({ loaderData, params }) => {
    const category = loaderData?.category ?? getCategoryBySlug(params.slug);
    if (!category) {
      return buildPageHead({
        title: "Category Not Found | OLXBazaar.store",
        description: "The requested marketplace category could not be found on OLXBazaar.store.",
        path: `/category/${params.slug}`,
        robots: "noindex,follow",
      });
    }

    return buildPageHead({
      title: category.seoTitle,
      description: category.description,
      path: `/category/${category.slug}`,
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Marketplace", path: "/dashboard" },
          { name: category.label, path: `/category/${category.slug}` },
        ]),
      ],
    });
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { category, listings } = Route.useLoaderData();

  if (!category) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
        <SiteHeader active="marketplace" />
        <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-8">
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-3xl font-medium">Category not found</h1>
            <p className="mt-3 text-[#5e5853]">
              This category does not exist. Explore all pre-owned student listings on
              OLXBazaar.store.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild className="bg-[#5b2c80] text-white hover:bg-[#482269]">
                <Link to="/dashboard">Browse Marketplace</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/">Go Home</Link>
              </Button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
      <SiteHeader active="marketplace" />

      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#756d65]">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link to="/" className="hover:text-[#5b2c80]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/dashboard" className="hover:text-[#5b2c80]">
                  Marketplace
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-[#26211d]">{category.label}</li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#6b4c7f]">
              OLXBazaar.store · GITAM Student Marketplace
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
              {category.label} for GITAM Students
            </h1>
            <p className="mt-4 text-base leading-7 text-[#5e5853]">{category.summary}</p>
          </div>

          <div className="mt-8">
            {listings.length > 0 ? (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {listings.map((item) => (
                  <li
                    key={item.id}
                    className="group overflow-hidden rounded-lg border border-[#e5ded5] bg-[#fffdf9] transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <Link to="/listings/$id" params={{ id: item.id }} className="block">
                      <div className="aspect-video overflow-hidden bg-[#f7f4ef]">
                        <img
                          src={item.images[0]}
                          alt={`${item.title} – ${item.category} at ${item.location}`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <div className="p-4">
                        {item.status !== "available" && (
                          <div className="mb-2">
                            <ListingStatusBadge status={item.status} />
                          </div>
                        )}
                        <h2 className="line-clamp-2 font-medium text-[#26211d]">{item.title}</h2>
                        <p className="mt-2 text-lg font-bold text-[#26211d]">
                          ₹{item.price.toLocaleString("en-IN")}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-[#756d65]">
                          <MapPin className="size-3.5 shrink-0" />
                          <span>{item.location}</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-[#d8d0c7] bg-[#f7f4ef] p-8 text-center sm:p-10">
                <Package className="mx-auto size-10 text-[#6b4c7f]" />
                <h2 className="mt-3 font-serif text-xl font-medium text-[#26211d]">
                  Browse {category.label} in the Marketplace
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#5e5853]">
                  New student listings are added regularly across GITAM Visakhapatnam, Hyderabad,
                  and Bengaluru. Open the marketplace to view active items or list your own.
                </p>
                <Button asChild className="mt-5 bg-[#5b2c80] text-white hover:bg-[#482269]">
                  <Link to="/dashboard">
                    Open Marketplace
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            )}
          </div>

          <section className="mt-12 border-t border-[#e7e0d8] pt-8">
            <h2 className="font-serif text-xl font-medium text-[#26211d]">
              Explore Other Student Marketplace Categories
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {MARKETPLACE_CATEGORIES.filter((c) => c.slug !== category.slug).map((other) => (
                <Link
                  key={other.slug}
                  to="/category/$slug"
                  params={{ slug: other.slug }}
                  className="rounded-md border border-[#e5ded5] bg-[#f7f4ef] px-3.5 py-2 text-sm font-medium text-[#38312c] transition-colors hover:border-[#5b2c80]/40 hover:text-[#5b2c80]"
                >
                  {other.label}
                </Link>
              ))}
            </div>
          </section>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
