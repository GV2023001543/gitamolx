import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { buildBreadcrumbSchema, buildPageHead, CONTACT_EMAIL } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () =>
    buildPageHead({
      title: "Terms of Service | OLXBazaar.store",
      description:
        "Terms of Service for OLXBazaar.store — the rules for using the GITAM student marketplace, listing items, and buying and selling on campus.",
      path: "/terms",
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Terms of Service", path: "/terms" },
        ]),
      ],
    }),
  component: TermsPage,
});

function TermsPage() {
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
              <li className="font-medium text-[#26211d]">Terms of Service</li>
            </ol>
          </nav>

          <p className="text-sm font-semibold text-[#6b4c7f]">OLXBazaar.store</p>
          <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] sm:text-5xl">
            Terms of Service
          </h1>
          <p className="mt-3 text-sm text-[#756d65]">Last updated: 10 December 2026</p>
          <p className="mt-4 text-base leading-7 text-[#5e5853] sm:text-lg">
            These terms govern your use of OLXBazaar.store, an independent student marketplace for
            GITAM students in Visakhapatnam, Hyderabad, and Bengaluru. By using the site, you agree
            to these terms.
          </p>

          <div className="mt-10 space-y-10 text-[#5e5853]">
            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Who can use the site
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>
                  Registration is open only to GITAM students with a valid @gitam.in or
                  @student.gitam.edu email address.
                </li>
                <li>
                  You must provide accurate information when you register, including your real name,
                  phone number, and roll number.
                </li>
                <li>
                  You are responsible for keeping your account credentials safe and for everything
                  done under your account.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Listings</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>
                  List only items you own and are allowed to sell, with an accurate title,
                  description, price, and photos. Do not misrepresent an item&apos;s condition.
                </li>
                <li>
                  You may not list illegal items, stolen goods, counterfeit products, weapons,
                  drugs, alcohol, animals, or anything that breaks the law or GITAM campus rules.
                </li>
                <li>
                  You are responsible for your listing. Keep its status up to date — mark it as sold
                  or unavailable when it no longer is.
                </li>
                <li>
                  We may remove any listing that breaks these terms or that we believe is misleading
                  or unsafe, without notice.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Buying and selling</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>
                  OLXBazaar.store is a listing platform only. We do not buy or sell items, handle
                  payments, deliver items, or guarantee any transaction.
                </li>
                <li>
                  Buyers and sellers arrange meetings themselves. We recommend meeting on campus, in
                  a public place, inspecting the item before paying, and paying in person.
                </li>
                <li>
                  Any agreement about price, condition, or returns is between the buyer and the
                  seller. We are not a party to it and are not responsible if a deal goes wrong.
                </li>
                <li>
                  Be respectful in messages. Harassment, spam, or pressuring another user is not
                  allowed.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Your content</h2>
              <p className="mt-3 leading-7">
                You keep ownership of the photos and text you post. By posting them, you give us
                permission to display them on the site so other users can see your listing. Do not
                post photos or text that belong to someone else or that infringe anyone&apos;s
                rights. If you believe a listing infringes your rights, contact us at{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-[#5b2c80] underline"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Accounts and termination
              </h2>
              <p className="mt-3 leading-7">
                We may suspend or close an account that breaks these terms, posts misleading or
                prohibited listings, or misuses the platform. You may close your account at any time
                by contacting us. When an account is closed, its listings are removed.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Disclaimers</h2>
              <p className="mt-3 leading-7">
                The site is provided &ldquo;as is&rdquo;, without warranties of any kind. We do not
                guarantee that listings are accurate, that items are as described, that the site
                will always be available, or that it will be free of errors. To the fullest extent
                allowed by law, we are not liable for any loss arising from your use of the site or
                from any transaction with another user.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Governing law and changes
              </h2>
              <p className="mt-3 leading-7">
                These terms are governed by the laws of India. We may update these terms from time
                to time and will change the &ldquo;Last updated&rdquo; date at the top of this page.
                Continued use of the site after a change means you accept the updated terms.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Contact us</h2>
              <p className="mt-3 leading-7">
                Questions about these terms? Email us at{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-[#5b2c80] underline"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
