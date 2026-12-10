export const SITE_URL = "https://olxbazaar.store";
export const SITE_NAME = "OLXBazaar.store";
export const SITE_DISPLAY_NAME = "OLX Bazaar";
export const SITE_TAGLINE = "Student Marketplace";
export const CREATOR_NAME = "Yeduri Vishnuvardhan";
export const CREATED_BY = "TeamDino";
export const CONTACT_EMAIL = "yedurivishnuvardhan18@gmail.com";

export const TEAM_DINO_URL: string | null = "https://teamdino.in";
export const GRADE_CALCULATOR_URL: string | null = "https://calculator.teamdino.in";

export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/campus.jpg`;
export const DEFAULT_OG_IMAGE_ALT =
  "Students walking across a green campus at GITAM, representing the OLXBazaar.store student marketplace";
export const DEFAULT_OG_IMAGE_WIDTH = 1792;
export const DEFAULT_OG_IMAGE_HEIGHT = 1008;

export type MarketplaceCategoryMeta = {
  slug: string;
  label: string;
  seoTitle: string;
  description: string;
  summary: string;
};

export const MARKETPLACE_CATEGORIES: MarketplaceCategoryMeta[] = [
  {
    slug: "books-notes",
    label: "Books & Notes",
    seoTitle: "Second Hand Books & Study Notes for GITAM Students | OLXBazaar.store",
    description:
      "Browse second hand textbooks, semester notes, reference guides, and study materials from students around GITAM Visakhapatnam, Hyderabad, and Bengaluru.",
    summary:
      "Find affordable second-hand textbooks, engineering guides, lab manuals, and semester study materials shared by fellow students.",
  },
  {
    slug: "laptops-computers",
    label: "Laptops & Computers",
    seoTitle: "Used Laptops & Computers for College Students | OLXBazaar.store",
    description:
      "Discover pre-owned laptops, monitors, keyboards, and student computing gear listed near GITAM campuses on OLXBazaar.store.",
    summary:
      "Explore pre-owned laptops, monitors, and student workstation accessories suitable for coding, coursework, and project work.",
  },
  {
    slug: "mobiles-accessories",
    label: "Mobiles & Accessories",
    seoTitle: "Second Hand Phones & Mobile Accessories | OLXBazaar.store",
    description:
      "Buy and sell used smartphones, chargers, cases, and mobile accessories within the GITAM student marketplace.",
    summary:
      "Compare pre-owned smartphones, power banks, cases, and everyday mobile accessories listed by campus sellers.",
  },
  {
    slug: "electronics",
    label: "Electronics",
    seoTitle: "Used Student Electronics & Audio Gear | OLXBazaar.store",
    description:
      "Find pre-owned headphones, calculators, smartwatches, and electronics for college students on OLXBazaar.store.",
    summary:
      "Shop used headphones, scientific calculators, desk lamps, and everyday student electronics.",
  },
  {
    slug: "furniture-home",
    label: "Furniture & Home",
    seoTitle: "Used Hostel & Room Furniture for Students | OLXBazaar.store",
    description:
      "Buy and sell pre-owned study chairs, desks, lamps, and hostel essentials near GITAM campuses.",
    summary:
      "Pick up pre-owned study chairs, tables, storage racks, and room essentials for hostel and off-campus living.",
  },
  {
    slug: "cycles-bikes",
    label: "Cycles & Bikes",
    seoTitle: "Used Cycles & Campus Commute Bikes | OLXBazaar.store",
    description:
      "Browse second hand bicycles and campus commute gear for students at GITAM Visakhapatnam, Hyderabad, and Bengaluru.",
    summary:
      "Find pre-owned geared and single-speed cycles for quick, budget-friendly campus commuting.",
  },
  {
    slug: "fashion-clothing",
    label: "Fashion & Clothing",
    seoTitle: "Pre-Owned Student Fashion & Essentials | OLXBazaar.store",
    description:
      "Explore pre-owned jackets, lab coats, footwear, and everyday student clothing on OLXBazaar.store.",
    summary: "Discover gently used student apparel, lab coats, and everyday accessories.",
  },
  {
    slug: "sports-fitness",
    label: "Sports & Fitness",
    seoTitle: "Used Sports & Fitness Gear for Students | OLXBazaar.store",
    description:
      "Buy and sell pre-owned badminton rackets, cricket gear, dumbbells, and sports equipment on OLXBazaar.store.",
    summary: "Browse pre-owned rackets, fitness accessories, and campus sports equipment.",
  },
  {
    slug: "others",
    label: "Others",
    seoTitle: "Pre-Owned Student Essentials & Miscellaneous Items | OLXBazaar.store",
    description:
      "Discover miscellaneous pre-owned student items, musical instruments, and campus essentials on OLXBazaar.store.",
    summary:
      "Explore other pre-owned student items and campus finds that do not fit standard categories.",
  },
];

export function getCategoryBySlug(slug: string): MarketplaceCategoryMeta | undefined {
  return MARKETPLACE_CATEGORIES.find((category) => category.slug === slug);
}

export function getCategoryByLabel(label: string): MarketplaceCategoryMeta | undefined {
  return MARKETPLACE_CATEGORIES.find(
    (category) => category.label.toLowerCase() === label.toLowerCase(),
  );
}

export function buildCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return normalized === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalized}`;
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    alternateName: [SITE_DISPLAY_NAME, "OLXBazaar", "OLX Bazaar GITAM"],
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/olxbazaar-logo.svg`,
    description:
      "Independent student marketplace for buying and selling pre-owned books, laptops, phones, cycles, and everyday essentials around GITAM campuses.",
    founder: {
      "@type": "Person",
      name: CREATOR_NAME,
    },
    parentOrganization: {
      "@type": "Organization",
      name: CREATED_BY,
      ...(TEAM_DINO_URL ? { url: TEAM_DINO_URL } : {}),
    },
  };
}

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: [SITE_DISPLAY_NAME, "OLXBazaar"],
    url: `${SITE_URL}/`,
    description:
      "Student marketplace connecting buyers and sellers around GITAM Visakhapatnam, Hyderabad, and Bengaluru campuses.",
    inLanguage: "en-IN",
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
    },
  };
}

export function buildPersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: CREATOR_NAME,
    affiliation: {
      "@type": "Organization",
      name: CREATED_BY,
      ...(TEAM_DINO_URL ? { url: TEAM_DINO_URL } : {}),
    },
  };
}

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

export function buildProductSchema(input: {
  id: string;
  title: string;
  description?: string;
  image: string;
  price: number;
  category: string;
}) {
  const canonicalUrl = buildCanonicalUrl(`/listings/${input.id}`);
  const absoluteImage = input.image.startsWith("http")
    ? input.image
    : `${SITE_URL}${input.image.startsWith("/") ? input.image : `/${input.image}`}`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.title,
    description:
      input.description?.trim() || `${input.title} listed in ${input.category} on ${SITE_NAME}.`,
    image: [absoluteImage],
    category: input.category,
    url: canonicalUrl,
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "INR",
      price: input.price,
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
    },
  };
}

type PageHeadOptions = {
  title: string;
  description: string;
  path: string;
  robots?: string;
  ogType?: "website" | "article" | "product";
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  jsonLd?: Record<string, unknown>[];
};

export function buildPageHead({
  title,
  description,
  path,
  robots = "index,follow",
  ogType = "website",
  image = DEFAULT_OG_IMAGE,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  imageWidth = DEFAULT_OG_IMAGE_WIDTH,
  imageHeight = DEFAULT_OG_IMAGE_HEIGHT,
  jsonLd = [],
}: PageHeadOptions) {
  const canonicalUrl = buildCanonicalUrl(path);
  const absoluteImage = image.startsWith("http")
    ? image
    : `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: robots },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_IN" },
      { property: "og:type", content: ogType },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonicalUrl },
      { property: "og:image", content: absoluteImage },
      { property: "og:image:alt", content: imageAlt },
      ...(image === DEFAULT_OG_IMAGE
        ? [
            { property: "og:image:width", content: String(imageWidth) },
            { property: "og:image:height", content: String(imageHeight) },
          ]
        : []),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: absoluteImage },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
    scripts: jsonLd.map((schema) => ({
      type: "application/ld+json",
      children: JSON.stringify(schema),
    })),
  };
}
