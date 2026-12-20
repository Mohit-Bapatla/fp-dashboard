import { PublicLink as Link } from "./navigation-link";
import { photos } from "@/components/campus/photos";
import { ModelImage } from "@/components/campus/model-image";
import styles from "./footer.module.css";

import { BrandMark } from "@/components/shared/brand-mark";
import { siteConfig } from "@/lib/site-config";

import { MarketingContainer } from "./page-shell";
import { SocialLinks } from "./social-links";
import { SubstackNewsletterLink } from "./substack-newsletter-link";

const footerGroups = [
  {
    title: "Explore",
    links: [
      { href: "/opportunities", label: "Opportunities" },
      { href: "/opportunities/guides", label: "Opportunity guides" },
      { href: "/share", label: "Schools & chapters" },
      { href: "/programs", label: "Programs" },
      { href: "/events", label: "Events" },
      { href: "/students", label: "Students" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { href: "/partners", label: "Partners" },
      { href: "/chapters", label: "Chapters" },
      { href: "/support", label: "Support Us" },
    ],
  },
  {
    title: "Organization",
    links: [
      { href: "/about", label: "About" },
      { href: "/impact", label: "Impact" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign In" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/accessibility", label: "Accessibility" },
      { href: "/data-deletion", label: "Data requests" },
    ],
  },
] as const;

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.bulletin}>
        <MarketingContainer className={styles.news}>
          <picture className="contents">
            <source
              className="hidden"
              type="image/avif"
              srcSet="/model/compact/postbox.avif"
            />
            <ModelImage
              src="/model/atelier/postbox-sm.webp"
              width={446}
              height={335}
              fetchPriority="low"
              loading="lazy"
              decoding="async"
              alt=""
            />
          </picture>
          <div>
            <h2>News from Future Physicians</h2>
            <p>Get new opportunities and event updates in your inbox.</p>
          </div>
          <SubstackNewsletterLink />
        </MarketingContainer>
      </div>
      <MarketingContainer className={styles.inside}>
        <div className={styles.columns}>
          <div>
            <BrandMark />
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              Explore healthcare opportunities, save listings and keep track of
              applications.
            </p>
            <p className="mt-3 max-w-sm text-xs leading-5 text-muted-foreground">
              {siteConfig.fiscalSponsor.relationship}
            </p>
            <SocialLinks />
          </div>
          <nav aria-label="Footer" className={styles.links}>
            {footerGroups.map(({ title, links }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        prefetch={
                          href.startsWith("/dashboard") ||
                          href.startsWith("/sign-")
                            ? false
                            : undefined
                        }
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <details className={styles.credits}>
          <summary>Illustrations &amp; photo credits</summary>
          <p id="credits">
            The architectural models and landscapes are AI illustrations.
            Photographs show representative settings and activities. They do not
            identify FP participants or partner sites.
          </p>
          <ul>
            {Object.entries(photos).map(([name, photo]) => (
              <li key={name}>
                <a href={photo.source} rel="noreferrer">
                  {photo.photographer} ·{" "}
                  {photo.source.includes("unsplash") ? "Unsplash" : "Pexels"}
                  <span className="sr-only"> — {photo.alt}</span>
                </a>
              </li>
            ))}
          </ul>
          <p>
            See the <a href={photos.lab.licenseUrl}>Pexels license</a> and the{" "}
            <a href={photos.auditorium.licenseUrl}>Unsplash license</a>.
          </p>
        </details>
        <div className={styles.finePrint}>
          <p>
            © {new Date().getUTCFullYear()} Future Physicians. All rights
            reserved.
          </p>
          <p>
            Opportunity details can change. Always review the official source
            before applying.
          </p>
        </div>
      </MarketingContainer>
    </footer>
  );
}
