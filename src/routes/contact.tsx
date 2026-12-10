import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { buildBreadcrumbSchema, buildPageHead, CONTACT_EMAIL } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    buildPageHead({
      title: "Contact Us | OLXBazaar.store",
      description:
        "Contact OLXBazaar.store — get help with your account or a listing, report a problem, or send feedback about the GITAM student marketplace.",
      path: "/contact",
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact" },
        ]),
      ],
    }),
  component: ContactPage,
});

const contactTopics = [
  {
    title: "Account help",
    body: "Trouble signing in, verifying your GITAM email, or completing your profile.",
  },
  {
    title: "Listing help",
    body: "A listing that will not post, photos that will not upload, or a status that needs correcting.",
  },
  {
    title: "Report a listing or user",
    body: "A listing that looks fake, misleading, or against our rules, or a user behaving badly.",
  },
  {
    title: "Feedback and ideas",
    body: "Something that would make the marketplace better for GITAM students.",
  },
] as const;

function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf9] text-[#26211d]">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#756d65]">
            <ol className="flex items-center gap-2">
              <li>
                <Link to="/" className="hover:text-[#5b2c80]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-[#26211d]">Contact Us</li>
            </ol>
          </nav>

          <p className="text-sm font-semibold text-[#6b4c7f]">OLXBazaar.store</p>
          <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] sm:text-5xl">
            Contact Us
          </h1>
          <p className="mt-4 text-base leading-7 text-[#5e5853] sm:text-lg">
            Questions about your account, a listing, or the marketplace? Write to us — we aim to
            reply within a few working days.
          </p>

          <div className="mt-8 rounded-xl border border-[#e5ded5] bg-[#f7f4ef] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#5b2c80]">
              <Mail className="size-5 shrink-0" />
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Email us</h2>
            </div>
            <p className="mt-3 leading-7 text-[#5e5853]">
              The fastest way to reach us is by email. Please include your registered GITAM email
              address and, if your message is about a listing, a link to it.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#5b2c80] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#482269]"
            >
              <Mail className="size-4" />
              {CONTACT_EMAIL}
            </a>
          </div>

          <h2 className="mt-10 font-serif text-2xl font-medium text-[#26211d]">
            What you can write about
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {contactTopics.map((topic) => (
              <li
                key={topic.title}
                className="rounded-lg border border-[#e5ded5] bg-[#fffdf9] px-4 py-4"
              >
                <h3 className="text-sm font-semibold text-[#26211d]">{topic.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-[#5e5853]">{topic.body}</p>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-sm leading-6 text-[#756d65]">
            Before writing, you may find answers on the{" "}
            <Link to="/about" className="font-medium text-[#5b2c80] underline">
              About page
            </Link>{" "}
            or in the{" "}
            <Link to="/privacy-policy" className="font-medium text-[#5b2c80] underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link to="/terms" className="font-medium text-[#5b2c80] underline">
              Terms of Service
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
