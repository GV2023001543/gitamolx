import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { buildBreadcrumbSchema, buildPageHead, CONTACT_EMAIL, CREATOR_NAME } from "@/lib/seo";

export const Route = createFileRoute("/privacy-policy")({
  head: () =>
    buildPageHead({
      title: "Privacy Policy | OLXBazaar.store",
      description:
        "Privacy Policy for OLXBazaar.store — what information the GITAM student marketplace collects, how it is used, cookies and Google advertising, and how to contact us.",
      path: "/privacy-policy",
      jsonLd: [
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy-policy" },
        ]),
      ],
    }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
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
              <li className="font-medium text-[#26211d]">Privacy Policy</li>
            </ol>
          </nav>

          <p className="text-sm font-semibold text-[#6b4c7f]">OLXBazaar.store</p>
          <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-[#756d65]">Last updated: 10 December 2026</p>
          <p className="mt-4 text-base leading-7 text-[#5e5853] sm:text-lg">
            OLXBazaar.store is an independent student marketplace for GITAM students in
            Visakhapatnam, Hyderabad, and Bengaluru, created by {CREATOR_NAME} under TeamDino. This
            policy explains what information we collect, how we use it, and the choices you have.
          </p>

          <div className="mt-10 space-y-10 text-[#5e5853]">
            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Information we collect
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>
                  <strong className="font-semibold text-[#38312c]">Account information:</strong>{" "}
                  your full name, GITAM email address, phone number, and roll number, which you
                  provide when you register and complete your profile.
                </li>
                <li>
                  <strong className="font-semibold text-[#38312c]">Listings:</strong> the title,
                  description, price, photos, category, and campus you provide when you list an item
                  for sale.
                </li>
                <li>
                  <strong className="font-semibold text-[#38312c]">Messages:</strong> messages you
                  send to other users through the marketplace chat.
                </li>
                <li>
                  <strong className="font-semibold text-[#38312c]">Technical information:</strong>{" "}
                  basic usage data such as the pages you visit, your browser type, and approximate
                  location, collected through standard server logs and analytics.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                How we use your information
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>To run the marketplace and let buyers and sellers find each other.</li>
                <li>
                  To verify that accounts belong to GITAM students (registration is limited to
                  @gitam.in and @student.gitam.edu email addresses).
                </li>
                <li>
                  To show your seller name and contact details to signed-in users viewing your
                  listings, so buyers can reach you. Your phone number and email are not shown to
                  visitors who are not signed in.
                </li>
                <li>
                  To keep the marketplace safe, including removing listings that break our rules.
                </li>
                <li>To respond when you contact us for help.</li>
              </ul>
              <p className="mt-3 leading-7">We do not sell your personal information to anyone.</p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Cookies and advertising
              </h2>
              <p className="mt-3 leading-7">
                We use cookies and similar local storage to keep you signed in and to remember your
                preferences. Our authentication and database are provided by Supabase, which sets
                the session cookies needed for sign-in to work.
              </p>
              <p className="mt-3 leading-7">
                Third-party vendors, including Google, use cookies to serve ads based on a
                user&apos;s prior visits to this website or other websites. Google&apos;s use of
                advertising cookies enables it and its partners to serve ads to you based on your
                visit to this site and/or other sites on the Internet. You may opt out of
                personalized advertising by visiting{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#5b2c80] underline"
                >
                  Google Ads Settings
                </a>
                . Alternatively, you can opt out of a third-party vendor&apos;s use of cookies for
                personalized advertising by visiting{" "}
                <a
                  href="https://www.aboutads.info/choices"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#5b2c80] underline"
                >
                  www.aboutads.info/choices
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Who we share information with
              </h2>
              <p className="mt-3 leading-7">
                We share information only with the service providers needed to run the site —
                Supabase for authentication, database, and file storage, and Google for advertising
                — and when required by law. Listing details you choose to publish (title,
                description, price, photos, campus, and status) are public. Your seller contact
                details are shown only to signed-in users.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Your choices and rights
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                <li>
                  You can edit your profile and your listings, mark a listing as sold or
                  unavailable, or delete a listing from your account at any time.
                </li>
                <li>
                  You can ask us to delete your account and personal information by emailing{" "}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-medium text-[#5b2c80] underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  . We will remove your account data, except for information we must keep for legal
                  or safety reasons.
                </li>
                <li>
                  You can clear cookies in your browser settings, but signing in will not work
                  without the session cookies described above.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Data security and retention
              </h2>
              <p className="mt-3 leading-7">
                We protect your information using the security controls of our hosting and database
                providers, and access is limited to what is needed to operate the marketplace. We
                keep your information only for as long as your account is active or as needed to
                provide the service, and delete it when you ask us to close your account.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Children</h2>
              <p className="mt-3 leading-7">
                OLXBazaar.store is intended for GITAM students. It is not directed at children under
                13, and we do not knowingly collect personal information from children under 13.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">
                Changes to this policy
              </h2>
              <p className="mt-3 leading-7">
                We may update this policy from time to time. When we do, we will change the
                &ldquo;Last updated&rdquo; date at the top of this page. Continued use of the site
                after a change means you accept the updated policy.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-medium text-[#26211d]">Contact us</h2>
              <p className="mt-3 leading-7">
                If you have any questions about this Privacy Policy, email us at{" "}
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
