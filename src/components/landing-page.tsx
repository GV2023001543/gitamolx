import { Link } from "@tanstack/react-router";
import { ArrowRight, Bike, BookOpen, Building2, Laptop, Smartphone, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";

const categories = [
  { label: "Books & study", Icon: BookOpen },
  { label: "Laptops & tech", Icon: Laptop },
  { label: "Phones", Icon: Smartphone },
  { label: "Cycles & bikes", Icon: Bike },
  { label: "Furniture & home", Icon: Sofa },
];

const campuses = ["Visakhapatnam", "Hyderabad", "Bengaluru"];

export function LandingPage() {
  return (
    <main className="min-h-screen bg-[#fffdf9] text-[#26211d]">
      <header className="border-b border-[#e7e0d8] bg-[#fffdf9]">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8"
        >
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2.5"
            aria-label="OLX Bazaar home"
          >
            <BrandLogo size="md" />
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            <a
              href="#categories"
              className="text-sm font-medium text-[#655d55] hover:text-[#5b2c80]"
            >
              Categories
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-[#655d55] hover:text-[#5b2c80]"
            >
              How it works
            </a>
            <a href="#campuses" className="text-sm font-medium text-[#655d55] hover:text-[#5b2c80]">
              Campuses
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="ghost" className="px-3 text-[#4c443e]">
              <Link to="/signin">Sign in</Link>
            </Button>
            <Button asChild className="rounded-md bg-[#5b2c80] text-white hover:bg-[#482269]">
              <Link to="/signup">Join OLX Bazaar</Link>
            </Button>
          </div>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="mb-5 text-sm font-semibold text-[#6b4c7f]">
            OLX Bazaar for the GITAM community
          </p>
          <h1 className="font-serif text-5xl font-medium leading-[1.08] tracking-[-0.03em] sm:text-6xl lg:text-[4.25rem]">
            Buy and sell with students at GITAM.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#5e5853] sm:text-lg">
            OLX Bazaar brings campus buying and selling together. Find pre-owned books, phones,
            laptops, cycles, and everyday essentials from students near you.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#756d65]">
            Available to browse across GITAM campuses in Visakhapatnam, Hyderabad, and Bengaluru.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-12 rounded-md bg-[#5b2c80] px-5 font-semibold text-white hover:bg-[#482269]"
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
              className="h-12 rounded-md border-[#d8d0c7] px-5 font-semibold text-[#38312c] hover:bg-[#f5f0e9]"
            >
              <Link to="/signup">Create an account</Link>
            </Button>
          </div>
        </div>

        <figure className="min-w-0">
          <img
            src="/images/campus.jpg"
            alt="Students walking through a green university campus"
            className="aspect-[16/10] w-full rounded-md object-cover"
            fetchPriority="high"
          />
          <figcaption className="mt-3 flex items-center gap-2 text-sm text-[#756d65]">
            <Building2 className="size-4 shrink-0 text-[#6b4c7f]" />A student marketplace for GITAM
            campus life
          </figcaption>
        </figure>
      </section>

      <section id="categories" className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl font-medium tracking-tight sm:text-3xl">
              Find what you need for campus life
            </h2>
            <p className="mt-3 leading-7 text-[#5e5853]">
              Browse useful second-hand finds from the GITAM student community.
            </p>
          </div>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map(({ label, Icon }) => (
              <li
                key={label}
                className="flex items-center gap-3 rounded-md border border-[#e5ded5] bg-[#fffdf9] p-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#efe9f2] text-[#5b3777]">
                  <Icon className="size-5" />
                </span>
                <span className="text-sm font-semibold text-[#38312c]">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#6b4c7f]">Simple and local</p>
          <h2 className="mt-3 font-serif text-2xl font-medium tracking-tight sm:text-3xl">
            A straightforward way to trade on campus
          </h2>
        </div>
        <ol className="mt-8 grid gap-8 border-t border-[#e7e0d8] pt-6 md:grid-cols-3 md:gap-10">
          <li>
            <span className="text-sm font-semibold text-[#6b4c7f]">01</span>
            <h3 className="mt-3 font-serif text-lg font-medium">Browse listings</h3>
            <p className="mt-2 text-sm leading-6 text-[#5e5853]">
              Explore student listings and filter by the things that matter to you.
            </p>
          </li>
          <li>
            <span className="text-sm font-semibold text-[#6b4c7f]">02</span>
            <h3 className="mt-3 font-serif text-lg font-medium">Check the details</h3>
            <p className="mt-2 text-sm leading-6 text-[#5e5853]">
              Review item information and seller details before getting in touch.
            </p>
          </li>
          <li>
            <span className="text-sm font-semibold text-[#6b4c7f]">03</span>
            <h3 className="mt-3 font-serif text-lg font-medium">Give it a new home</h3>
            <p className="mt-2 text-sm leading-6 text-[#5e5853]">
              Buy or sell pre-owned essentials within your campus community.
            </p>
          </li>
        </ol>
      </section>

      <section id="campuses" className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#6b4c7f]">Around GITAM</p>
              <h2 className="mt-3 font-serif text-2xl font-medium tracking-tight sm:text-3xl">
                One marketplace, three campuses
              </h2>
              <p className="mt-3 leading-7 text-[#5e5853]">
                Find campus listings in the cities where the GITAM community lives and studies.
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
          <ul className="mt-7 grid gap-3 md:grid-cols-3">
            {campuses.map((campus) => (
              <li key={campus} className="rounded-md border border-[#e5ded5] bg-[#fffdf9] p-5">
                <p className="text-sm font-medium text-[#71675f]">GITAM campus</p>
                <h3 className="mt-1 font-serif text-lg font-medium text-[#38312c]">{campus}</h3>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-sm text-[#756d65] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center text-[#26211d]"
          aria-label="OLX Bazaar home"
        >
          <BrandLogo size="sm" />
        </Link>
        <p>Buy and sell pre-owned essentials with students at GITAM.</p>
        <Link to="/dashboard" className="font-medium text-[#5b2c80] hover:text-[#482269]">
          Browse listings
        </Link>
      </footer>
    </main>
  );
}
