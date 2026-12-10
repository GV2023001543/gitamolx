import { Link } from "@tanstack/react-router";
import { ArrowRight, Bike, BookOpen, Building2, Laptop, Smartphone, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

const categories = [
  {
    label: "Books & Study",
    subtitle: "Textbooks, lab manuals & notes",
    slug: "books-notes",
    Icon: BookOpen,
  },
  {
    label: "Laptops & Tech",
    subtitle: "Pre-owned laptops & monitors",
    slug: "laptops-computers",
    Icon: Laptop,
  },
  {
    label: "Phones & Gear",
    subtitle: "Smartphones & accessories",
    slug: "mobiles-accessories",
    Icon: Smartphone,
  },
  {
    label: "Cycles & Bikes",
    subtitle: "Campus commute bicycles",
    slug: "cycles-bikes",
    Icon: Bike,
  },
  {
    label: "Furniture & Home",
    subtitle: "Study desks, chairs & lamps",
    slug: "furniture-home",
    Icon: Sofa,
  },
] as const;

const campuses = [
  {
    city: "Visakhapatnam",
    campus: "GITAM Rushikonda",
    description:
      "Connect with buyers and sellers across Visakhapatnam for textbooks, electronics, and hostel essentials.",
  },
  {
    city: "Hyderabad",
    campus: "GITAM Rudraram",
    description:
      "Browse pre-owned laptops, study furniture, and everyday student items around Hyderabad campus.",
  },
  {
    city: "Bengaluru",
    campus: "GITAM Dodballapur",
    description:
      "Trade cycles, gadgets, and semester materials locally within the Bengaluru student community.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
      <SiteHeader active="home" />

      <main className="flex-1">
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-8 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e5ded5] bg-[#f7f4ef] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#5b2c80]">
              <span>OLXBazaar.store</span>
              <span aria-hidden="true">·</span>
              <span>Student Marketplace</span>
            </div>

            <h1 className="mt-5 font-serif text-3xl font-medium leading-[1.12] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]">
              GITAM Student Marketplace to Buy &amp; Sell Pre-Owned Essentials
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#5e5853] sm:text-lg">
              OLXBazaar.store (also known as OLX Bazaar) brings campus buying and selling together.
              Discover second hand books, used laptops for students, pre-owned phones, cycles, and
              hostel furniture around GITAM campuses.
            </p>

            <p className="mt-3 text-sm leading-6 text-[#756d65]">
              Built by TeamDino for students and local buyers in Visakhapatnam, Hyderabad, and
              Bengaluru—with zero listing fees and direct peer discovery.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-md bg-[#5b2c80] px-6 font-semibold text-white shadow-sm hover:bg-[#482269]"
              >
                <Link to="/dashboard">
                  Browse campus listings
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-md border-[#d8d0c7] px-6 font-semibold text-[#38312c] hover:bg-[#f5f0e9]"
              >
                <Link to="/signup">Create an account</Link>
              </Button>
            </div>
          </div>

          <figure className="min-w-0">
            <div className="overflow-hidden rounded-xl border border-[#e5ded5] bg-[#f7f4ef] shadow-sm">
              <img
                src="/images/campus.jpg"
                alt="Students walking through a green GITAM university campus on OLXBazaar.store"
                width={1792}
                height={1008}
                className="aspect-[16/10] w-full object-cover"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <figcaption className="mt-3 flex items-center gap-2 text-sm text-[#756d65]">
              <Building2 className="size-4 shrink-0 text-[#6b4c7f]" />
              <span>An independent student marketplace for GITAM campus life</span>
            </figcaption>
          </figure>
        </section>

        <section id="categories" className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-serif text-2xl font-medium tracking-tight sm:text-3xl">
                  Buy and sell second hand products for college life
                </h2>
                <p className="mt-2.5 leading-7 text-[#5e5853]">
                  Explore popular categories on OLX Bazaar for GITAM students, from semester
                  textbooks and engineering notes to used laptops, phones, and campus cycles.
                </p>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#5b2c80] hover:text-[#482269]"
              >
                View all listings
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <ul className="mt-7 grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {categories.map(({ label, subtitle, slug, Icon }) => (
                <li key={slug}>
                  <Link
                    to="/category/$slug"
                    params={{ slug }}
                    className="group flex h-full items-start gap-3.5 rounded-lg border border-[#e5ded5] bg-[#fffdf9] p-4 transition-all hover:-translate-y-0.5 hover:border-[#5b2c80]/40 hover:shadow-sm"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#efe9f2] text-[#5b3777] transition-colors group-hover:bg-[#5b2c80] group-hover:text-white">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-[#26211d]">{label}</span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#756d65]">
                        {subtitle}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#6b4c7f]">Simple &amp; transparent</p>
            <h2 className="mt-2 font-serif text-2xl font-medium tracking-tight sm:text-3xl">
              How the GITAM campus marketplace works
            </h2>
          </div>

          <ol className="mt-8 grid gap-6 border-t border-[#e7e0d8] pt-8 md:grid-cols-3 md:gap-8">
            <li className="rounded-lg border border-[#ece6de] bg-[#fffdf9] p-5">
              <span className="inline-block rounded bg-[#efe9f2] px-2.5 py-0.5 text-xs font-semibold text-[#5b3777]">
                Step 01
              </span>
              <h3 className="mt-3 font-serif text-lg font-medium">Browse student listings</h3>
              <p className="mt-2 text-sm leading-6 text-[#5e5853]">
                Search used laptops, second hand books, phones, cycles, and room essentials filtered
                by category, price range, and campus.
              </p>
            </li>
            <li className="rounded-lg border border-[#ece6de] bg-[#fffdf9] p-5">
              <span className="inline-block rounded bg-[#efe9f2] px-2.5 py-0.5 text-xs font-semibold text-[#5b3777]">
                Step 02
              </span>
              <h3 className="mt-3 font-serif text-lg font-medium">Review item details</h3>
              <p className="mt-2 text-sm leading-6 text-[#5e5853]">
                Inspect product photos, condition notes, purchase history, and seller details before
                reaching out.
              </p>
            </li>
            <li className="rounded-lg border border-[#ece6de] bg-[#fffdf9] p-5">
              <span className="inline-block rounded bg-[#efe9f2] px-2.5 py-0.5 text-xs font-semibold text-[#5b3777]">
                Step 03
              </span>
              <h3 className="mt-3 font-serif text-lg font-medium">Trade around campus</h3>
              <p className="mt-2 text-sm leading-6 text-[#5e5853]">
                Connect directly with fellow buyers and sellers near GITAM campuses to give useful
                items a second life.
              </p>
            </li>
          </ol>
        </section>

        <section id="campuses" className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-[#6b4c7f]">Around GITAM</p>
                <h2 className="mt-2 font-serif text-2xl font-medium tracking-tight sm:text-3xl">
                  One student marketplace, three GITAM campuses
                </h2>
                <p className="mt-2.5 leading-7 text-[#5e5853]">
                  Find campus listings and buy or sell near GITAM in Visakhapatnam, Hyderabad, and
                  Bengaluru.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="w-fit rounded-md border-[#d8d0c7] bg-[#fffdf9] text-[#38312c] hover:bg-[#f1ece5]"
              >
                <Link to="/dashboard">
                  Explore OLX Bazaar
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <ul className="mt-7 grid gap-4 md:grid-cols-3">
              {campuses.map((item) => (
                <li
                  key={item.city}
                  className="rounded-lg border border-[#e5ded5] bg-[#fffdf9] p-5 sm:p-6"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6b4c7f]">
                    {item.campus}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl font-medium text-[#26211d]">
                    {item.city}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#5e5853]">{item.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-14">
          <div className="flex flex-col gap-6 rounded-xl border border-[#e5ded5] bg-[#f7f4ef] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6b4c7f]">Built by TeamDino</p>
              <h2 className="mt-1.5 font-serif text-2xl font-medium tracking-tight">
                About OLXBazaar.store &amp; Student Resources
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#5e5853]">
                OLXBazaar.store is an independent student marketplace created by Yeduri
                Vishnuvardhan under TeamDino, and is not officially affiliated with OLX. Learn more
                about the platform, TeamDino academic resources, and the GITAM Grade Calculator.
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              className="w-fit shrink-0 rounded-md border-[#d8d0c7] bg-[#fffdf9] text-[#38312c] hover:bg-[#f1ece5]"
            >
              <Link to="/about">
                About OLXBazaar.store
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
