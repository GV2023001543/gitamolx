import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  ShoppingBag,
  User,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildPageHead,
  buildPersonSchema,
  CREATOR_NAME,
  GRADE_CALCULATOR_URL,
  MARKETPLACE_CATEGORIES,
  TEAM_DINO_URL,
} from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    buildPageHead({
      title: "About OLXBazaar.store | Created by TeamDino",
      description:
        "Learn about OLXBazaar.store, an independent GITAM student marketplace created by Yeduri Vishnuvardhan and TeamDino, plus TeamDino academic resources and the GITAM Grade Calculator.",
      path: "/about",
      jsonLd: [
        buildOrganizationSchema(),
        buildPersonSchema(),
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
      ],
    }),
  component: AboutPage,
});

const supportedItems = [
  "Books and academic materials",
  "Laptops and computers",
  "Smartphones and electronics",
  "Cycles and campus commute gear",
  "Furniture and hostel essentials",
  "Everyday student essentials",
] as const;

const teamDinoResources = [
  "Semester-wise academic resources",
  "Subject-wise notes",
  "Previous year question papers",
  "Student learning resources",
  "Academic support tools",
] as const;

function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
      <SiteHeader active="about" />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#756d65]">
            <ol className="flex items-center gap-2">
              <li>
                <Link to="/" className="hover:text-[#5b2c80]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-[#26211d]">About</li>
            </ol>
          </nav>

          <p className="text-sm font-semibold text-[#6b4c7f]">
            OLXBazaar.store · Student Marketplace
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] sm:text-5xl">
            About OLXBazaar.store
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[#5e5853] sm:text-lg">
            OLXBazaar.store is an independent student marketplace designed to make buying and
            selling pre-owned products easier for students and local buyers around GITAM campuses in
            Visakhapatnam, Hyderabad, and Bengaluru.
          </p>
        </section>

        <section className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
            <div className="flex items-center gap-2.5 text-[#5b2c80]">
              <ShoppingBag className="size-5 shrink-0" />
              <h2 className="font-serif text-2xl font-medium text-[#26211d] sm:text-3xl">
                What Students Can Buy and Sell
              </h2>
            </div>
            <p className="mt-3 max-w-3xl leading-7 text-[#5e5853]">
              Whether you are searching for second hand books, used laptops for students, or hostel
              furniture, OLXBazaar.store makes campus buying and selling convenient and accessible.
              Anyone with a valid GITAM email address (@gitam.in or @student.gitam.edu) can
              register, browse listings, and post items. OLXBazaar.store is an independent student
              platform and is not officially affiliated with OLX.
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {supportedItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 rounded-lg border border-[#e5ded5] bg-[#fffdf9] px-4 py-3 text-sm font-medium text-[#38312c]"
                >
                  <CheckCircle2 className="size-4 shrink-0 text-[#5b2c80]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Button
                asChild
                className="min-h-11 w-full justify-center rounded-md bg-[#5b2c80] text-white hover:bg-[#482269] sm:min-h-9 sm:w-auto"
              >
                <Link to="/dashboard">
                  Explore marketplace listings
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              {MARKETPLACE_CATEGORIES.slice(0, 4).map((category) => (
                <Button
                  key={category.slug}
                  asChild
                  variant="outline"
                  className="min-h-11 w-full justify-center rounded-md border-[#d8d0c7] bg-[#fffdf9] text-[#38312c] hover:bg-[#f1ece5] sm:min-h-9 sm:w-auto"
                >
                  <Link to="/category/$slug" params={{ slug: category.slug }}>
                    {category.label}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
          <div className="rounded-xl border border-[#e5ded5] bg-[#fffdf9] p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2.5 text-[#5b2c80]">
              <User className="size-5 shrink-0" />
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">About the Creator</h2>
            </div>
            <p className="mt-4 text-lg font-semibold text-[#26211d]">{CREATOR_NAME}</p>
            <p className="mt-2 leading-7 text-[#5e5853]">
              The OLXBazaar.store project was created by {CREATOR_NAME} as part of TeamDino to give
              GITAM students and campus communities a focused, easy-to-use place to buy and sell
              pre-owned items locally.
            </p>
          </div>
        </section>

        <section id="teamdino" className="border-y border-[#e7e0d8] bg-[#f7f4ef]">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
            <div className="flex items-center gap-2.5 text-[#5b2c80]">
              <GraduationCap className="size-5 shrink-0" />
              <h2 className="font-serif text-2xl font-medium text-[#26211d] sm:text-3xl">
                About TeamDino
              </h2>
            </div>
            <p className="mt-3 max-w-3xl leading-7 text-[#5e5853]">
              TeamDino is a student-focused initiative dedicated to building practical digital
              platforms and academic resources for students. Alongside its academic platform,
              OLXBazaar.store was created by TeamDino as a dedicated campus marketplace.
              OLXBazaar.store is the marketplace project and does not replace the official TeamDino
              academic platform.
            </p>

            <h3 className="mt-6 font-serif text-lg font-medium text-[#26211d]">
              TeamDino Academic Platform Resources
            </h3>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {teamDinoResources.map((resource) => (
                <li
                  key={resource}
                  className="flex items-center gap-2.5 rounded-lg border border-[#e5ded5] bg-[#fffdf9] px-4 py-3 text-sm text-[#38312c]"
                >
                  <CheckCircle2 className="size-4 shrink-0 text-[#5b2c80]" />
                  <span>{resource}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              {TEAM_DINO_URL ? (
                <Button
                  asChild
                  className="h-auto min-h-11 w-full max-w-full rounded-md bg-[#5b2c80] text-white hover:bg-[#482269] sm:h-9 sm:min-h-9 sm:w-auto"
                >
                  <a href={TEAM_DINO_URL} target="_blank" rel="noopener noreferrer">
                    <span className="min-w-0 whitespace-normal text-left">
                      Visit TeamDino – Student Academic Platform
                    </span>
                    <ExternalLink className="size-4" />
                  </a>
                </Button>
              ) : (
                <p className="rounded-lg border border-dashed border-[#d8d0c7] bg-[#fffdf9] px-4 py-3 text-sm text-[#5e5853]">
                  Official TeamDino website link will be added here once configured.
                </p>
              )}
            </div>
          </div>
        </section>

        <section id="grade-calculator" className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
          <div className="rounded-xl border border-[#e5ded5] bg-[#fffdf9] p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2.5 text-[#5b2c80]">
              <Calculator className="size-5 shrink-0" />
              <h2 className="font-serif text-2xl font-medium text-[#26211d] sm:text-3xl">
                GITAM Grade Calculator – TeamDino Academic Tool
              </h2>
            </div>
            <p className="mt-3 max-w-3xl leading-7 text-[#5e5853]">
              The TeamDino GITAM Grade Calculator is an academic support tool built for GITAM
              students who want a quick, reliable way to calculate semester GPA and cumulative CGPA
              from course credits and grades. It is part of TeamDino&apos;s suite of student
              academic tools.
            </p>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-[#5e5853]">
              <li>Designed for GITAM students tracking semester and cumulative grade points</li>
              <li>Part of the TeamDino academic tools ecosystem</li>
              <li>Accessible alongside TeamDino&apos;s study notes and question paper resources</li>
            </ul>
            <div className="mt-6">
              {GRADE_CALCULATOR_URL ? (
                <Button
                  asChild
                  className="h-auto min-h-11 w-full max-w-full rounded-md bg-[#5b2c80] text-white hover:bg-[#482269] sm:h-9 sm:min-h-9 sm:w-auto"
                >
                  <a href={GRADE_CALCULATOR_URL} target="_blank" rel="noopener noreferrer">
                    <span className="min-w-0 whitespace-normal text-left">
                      GITAM Grade Calculator – Open Student Grade Calculator
                    </span>
                    <ExternalLink className="size-4" />
                  </a>
                </Button>
              ) : (
                <p className="rounded-lg border border-dashed border-[#d8d0c7] bg-[#f7f4ef] px-4 py-3 text-sm text-[#5e5853]">
                  Official GITAM Grade Calculator link will be added here once configured.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
