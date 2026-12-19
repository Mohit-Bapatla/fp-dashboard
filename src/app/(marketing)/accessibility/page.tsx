import Link from "next/link";

import { PolicyPage } from "@/components/marketing/policy-page";
import { secondaryButtonClass } from "@/components/marketing/page-shell";
import { createPublicMetadata } from "@/lib/public-metadata";
import { siteConfig } from "@/lib/site-config";

export const metadata = createPublicMetadata({
  description:
    "Future Physicians accessibility goals, known limitations, and support options.",
  path: "/accessibility",
  title: "Accessibility",
});

const reviewDate = "July 19, 2026";

export default function AccessibilityPage() {
  return (
    <PolicyPage
      description="Our current accessibility goals, testing approach, known limitations, and ways to request help or an accommodation."
      eyebrow="Accessibility"
      title="Access should not be a barrier."
      note={
        <>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Last reviewed
          </p>
          <p className="mt-3 text-sm font-semibold text-brand-navy">
            {reviewDate}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            This statement is a transparent product-status summary. It is not an
            ADA or WCAG certification.
          </p>
          <Link
            className={`${secondaryButtonClass} mt-5 w-full`}
            href="/contact#general-support"
          >
            Contact support
          </Link>
        </>
      }
      sections={[
        {
          title: "Our target",
          content: (
            <p>
              Future Physicians aims to meet WCAG 2.2 Level AA across public
              pages and core dashboard workflows. This is an ongoing target, not
              a claim of certification or complete conformance.
            </p>
          ),
        },
        {
          title: "How we review access",
          content: (
            <p>
              We use keyboard-only checks, automated accessibility scans,
              responsive reflow checks, zoom testing, and selected screen reader
              checks. Automated tools cannot establish conformance on their own,
              and independent expert review remains recommended.
            </p>
          ),
        },
        {
          title: "Known limitations",
          content: (
            <p>
              Some third-party authentication and external opportunity pages are
              controlled by their providers. Uploaded resumes and other source
              documents may retain inaccessible formatting from the original
              file. Comprehensive VoiceOver and NVDA coverage of every
              authenticated workflow is still in progress.
            </p>
          ),
        },
        {
          title: "Help and accommodations",
          content: (
            <p>
              If you cannot access a page, application step, document, or
              opportunity, email{" "}
              <a
                className="font-semibold text-primary underline underline-offset-4"
                href={`mailto:${siteConfig.emails.support}?subject=Accessibility%20request`}
              >
                {siteConfig.emails.support}
              </a>
              . Describe the page or task and the format or assistance you need.
              Do not include sensitive health, identity, profile, or resume
              information in the first email.
            </p>
          ),
        },
      ]}
    />
  );
}
