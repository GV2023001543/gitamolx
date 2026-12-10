import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { CREATOR_NAME, MARKETPLACE_CATEGORIES } from "@/lib/seo";

type SiteHeaderProps = {
  active?: "home" | "about" | "marketplace";
};

export function SiteHeader({ active }: SiteHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-[#5b2c80]" : "text-[#5e5853] hover:text-[#5b2c80]"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#e7e0d8]/90 bg-[#fffdf9]/95 backdrop-blur supports-[backdrop-filter]:bg-[#fffdf9]/85">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8"
      >
        <Link
          to="/"
          className="inline-flex min-w-0 shrink-0 items-center gap-2.5"
          aria-label="OLXBazaar.store home"
          onClick={() => setMobileMenuOpen(false)}
        >
          <BrandLogo size="md" />
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          <Link to="/" className={navLinkClass(active === "home")}>
            Home
          </Link>
          <Link to="/dashboard" className={navLinkClass(active === "marketplace")}>
            Marketplace
          </Link>
          <a href="/#categories" className={navLinkClass(false)}>
            Categories
          </a>
          <Link to="/about" className={navLinkClass(active === "about")}>
            About
          </Link>
        </div>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <Button asChild variant="ghost" className="px-3.5 text-[#4c443e] hover:bg-[#f5f0e9]">
            <Link to="/signin">Sign in</Link>
          </Button>
          <Button asChild className="rounded-md bg-[#5b2c80] px-4 text-white hover:bg-[#482269]">
            <Link to="/dashboard">Browse listings</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Button
            asChild
            size="sm"
            className="min-h-11 rounded-md bg-[#5b2c80] px-3 text-xs font-semibold text-white hover:bg-[#482269]"
          >
            <Link to="/dashboard">Browse</Link>
          </Button>
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex size-11 items-center justify-center rounded-md border border-[#e5ded5] bg-[#fffdf9] text-[#38312c] transition-colors hover:bg-[#f5f0e9]"
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="border-t border-[#e7e0d8] bg-[#fffdf9] px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-3 text-sm font-medium text-[#38312c] hover:bg-[#f5f0e9]"
            >
              Home
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-3 text-sm font-medium text-[#38312c] hover:bg-[#f5f0e9]"
            >
              Marketplace
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md px-3 py-3 text-sm font-medium text-[#38312c] hover:bg-[#f5f0e9]"
            >
              About OLXBazaar &amp; TeamDino
            </Link>
            <div className="mt-3 flex flex-col gap-2 border-t border-[#e7e0d8] pt-3">
              <Button
                asChild
                variant="outline"
                className="min-h-11 w-full justify-center border-[#d8d0c7]"
              >
                <Link to="/signin" onClick={() => setMobileMenuOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button
                asChild
                className="min-h-11 w-full justify-center bg-[#5b2c80] text-white hover:bg-[#482269]"
              >
                <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                  Create an account
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e7e0d8] bg-[#f7f4ef]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center text-[#26211d]"
              aria-label="OLXBazaar.store home"
            >
              <BrandLogo size="sm" />
            </Link>
            <p className="mt-3 max-w-md text-sm leading-6 text-[#5e5853]">
              An independent student marketplace connecting buyers and sellers around GITAM
              Visakhapatnam, Hyderabad, and Bengaluru campuses. Created by {CREATOR_NAME} under
              TeamDino. Not officially affiliated with OLX.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6b4c7f]">
              Marketplace
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/dashboard" className="text-[#4c443e] hover:text-[#5b2c80]">
                  Browse all listings
                </Link>
              </li>
              {MARKETPLACE_CATEGORIES.slice(0, 4).map((category) => (
                <li key={category.slug}>
                  <Link
                    to="/category/$slug"
                    params={{ slug: category.slug }}
                    className="text-[#4c443e] hover:text-[#5b2c80]"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6b4c7f]">
              Platform &amp; Resources
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="text-[#4c443e] hover:text-[#5b2c80]">
                  About OLXBazaar.store
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#4c443e] hover:text-[#5b2c80]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="text-[#4c443e] hover:text-[#5b2c80]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-[#4c443e] hover:text-[#5b2c80]">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a href="/about#teamdino" className="text-[#4c443e] hover:text-[#5b2c80]">
                  TeamDino Academic Platform
                </a>
              </li>
              <li>
                <a href="/about#grade-calculator" className="text-[#4c443e] hover:text-[#5b2c80]">
                  GITAM Grade Calculator
                </a>
              </li>
              <li>
                <Link to="/signin" className="text-[#4c443e] hover:text-[#5b2c80]">
                  Sign in / Register
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[#e5ded5] pt-6 text-xs text-[#756d65] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} OLXBazaar.store · Built by TeamDino</p>
          <p>Visakhapatnam · Hyderabad · Bengaluru</p>
        </div>
      </div>
    </footer>
  );
}
