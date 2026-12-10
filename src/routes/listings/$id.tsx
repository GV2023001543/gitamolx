import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, Tag } from "lucide-react";
import { LISTING_STATUS_META } from "@/lib/gitam";
import { ListingStatusBadge } from "@/components/listing-status";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { getPublicListingById } from "@/lib/public-listings";
import {
  buildBreadcrumbSchema,
  buildPageHead,
  buildProductSchema,
  getCategoryByLabel,
} from "@/lib/seo";

export const Route = createFileRoute("/listings/$id")({
  loader: async ({ params }) => {
    const listing = await getPublicListingById({ data: params.id });
    return { listing };
  },
  head: ({ loaderData, params }) => {
    const listing = loaderData?.listing;
    if (!listing) {
      return buildPageHead({
        title: "Listing Unavailable | OLXBazaar.store",
        description: "This listing is no longer available on OLXBazaar.store.",
        path: `/listings/${params.id}`,
        robots: "noindex,follow",
      });
    }

    const categoryMeta = getCategoryByLabel(listing.category);
    const formattedPrice = `₹${listing.price.toLocaleString("en-IN")}`;
    const primaryImage = listing.images[0] ?? "/images/laptop.jpg";
    const description =
      listing.description?.trim().slice(0, 155) ||
      `${listing.title} (${listing.category}) available for ${formattedPrice} at ${listing.location} on OLXBazaar.store.`;

    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Marketplace", path: "/dashboard" },
      ...(categoryMeta
        ? [{ name: categoryMeta.label, path: `/category/${categoryMeta.slug}` }]
        : []),
      { name: listing.title, path: `/listings/${listing.id}` },
    ];

    return buildPageHead({
      title: `${listing.title} – ${formattedPrice} | OLXBazaar.store`,
      description,
      path: `/listings/${listing.id}`,
      ogType: "product",
      image: primaryImage,
      imageAlt: `${listing.title} – ${listing.category} at ${listing.location}`,
      jsonLd: [
        buildBreadcrumbSchema(breadcrumbs),
        buildProductSchema({
          id: listing.id,
          title: listing.title,
          description: listing.description,
          image: primaryImage,
          price: listing.price,
          category: listing.category,
        }),
      ],
    });
  },
  component: PublicListingDetailPage,
});

function formatPurchaseMonth(value: string | null) {
  if (!value) return null;
  const [year, month] = value.slice(0, 7).split("-").map(Number);
  if (!year || !month) return null;
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1),
  );
}

function PublicListingDetailPage() {
  const { listing } = Route.useLoaderData();

  if (!listing) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
        <SiteHeader active="marketplace" />
        <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-8">
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-serif text-3xl font-medium">Listing not found</h1>
            <p className="mt-3 text-[#5e5853]">
              This product listing may have been sold, removed, or is no longer available.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild className="bg-[#5b2c80] text-white hover:bg-[#482269]">
                <Link to="/dashboard">Browse Active Listings</Link>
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

  const categoryMeta = getCategoryByLabel(listing.category);
  const purchaseMonthLabel = formatPurchaseMonth(listing.purchaseMonth);

  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
      <SiteHeader active="marketplace" />

      <main className="flex-1">
        <article className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[#756d65]">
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
              {categoryMeta && (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <Link
                      to="/category/$slug"
                      params={{ slug: categoryMeta.slug }}
                      className="hover:text-[#5b2c80]"
                    >
                      {categoryMeta.label}
                    </Link>
                  </li>
                </>
              )}
              <li aria-hidden="true">/</li>
              <li className="font-medium text-[#26211d]">{listing.title}</li>
            </ol>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#e5ded5] bg-[#f7f4ef]">
                <img
                  src={listing.images[0]}
                  alt={`${listing.title} – ${listing.category} listed at ${listing.location}`}
                  className="aspect-video w-full object-cover"
                  fetchPriority="high"
                />
              </div>
              {listing.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2.5">
                  {listing.images.slice(1, 5).map((imgUrl, index) => (
                    <img
                      key={imgUrl}
                      src={imgUrl}
                      alt={`${listing.title} image ${index + 2}`}
                      className="aspect-square w-full rounded-lg border border-[#e5ded5] object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#e5ded5] bg-[#fffdf9] p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9f2] px-3 py-1 text-xs font-semibold text-[#5b3777]">
                  <Tag className="size-3.5" />
                  <span>{listing.category}</span>
                </div>
                <ListingStatusBadge status={listing.status} />
              </div>
              {listing.status === "sold" && (
                <p className="mt-3 text-sm font-medium text-[#5e5853]">
                  This item has been sold and is not purchasable.
                </p>
              )}
              {listing.status === "in_progress" && (
                <p className="mt-3 text-sm text-[#5e5853]">
                  {LISTING_STATUS_META.in_progress.description}
                </p>
              )}

              <h1 className="mt-3 font-serif text-2xl font-medium tracking-tight text-[#26211d] sm:text-3xl">
                {listing.title}
              </h1>

              <p className="mt-4 text-3xl font-bold text-[#26211d]">
                ₹{listing.price.toLocaleString("en-IN")}
              </p>

              {listing.originalPrice != null && (
                <p className="mt-1 text-sm text-[#756d65]">
                  Original price: ₹{listing.originalPrice.toLocaleString("en-IN")}
                </p>
              )}

              <div className="mt-4 space-y-2 text-sm text-[#5e5853]">
                <p className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-[#6b4c7f]" />
                  <span>Campus location: {listing.location}</span>
                </p>
                {purchaseMonthLabel && (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 shrink-0 text-[#6b4c7f]" />
                    <span>Purchased: {purchaseMonthLabel}</span>
                  </p>
                )}
              </div>

              <div className="mt-6 border-t border-[#e7e0d8] pt-5">
                <h2 className="font-serif text-lg font-medium text-[#26211d]">Item Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#5e5853]">
                  {listing.description?.trim() ||
                    `Pre-owned ${listing.title} listed in ${listing.category} at ${listing.location} on OLXBazaar.store.`}
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-[#e5ded5] bg-[#f7f4ef] p-4">
                <h2 className="font-serif text-lg font-medium text-[#26211d]">
                  Seller Information
                </h2>
                {listing.sellerName ? (
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#5e5853]">
                    <span className="font-medium text-[#26211d]">{listing.sellerName}</span>
                    {listing.sellerVerifiedGitam && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <BadgeCheck className="size-4" />
                        Verified GITAM seller
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-[#5e5853]">Seller details are not available.</p>
                )}
                <p className="mt-1 text-xs leading-5 text-[#756d65]">
                  Phone number, GITAM email and roll number are shown to signed-in users in the
                  marketplace.
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="bg-[#5b2c80] text-white hover:bg-[#482269]">
                  <Link to="/signin">Sign in to contact seller</Link>
                </Button>
                <Button asChild variant="outline" className="border-[#d8d0c7]">
                  <Link to="/dashboard">
                    <ArrowLeft className="size-4" />
                    Back to Marketplace
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
