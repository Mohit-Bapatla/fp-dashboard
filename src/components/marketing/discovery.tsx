import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { MarketingContainer } from "./page-shell";
import { JsonLd } from "./json-ld";
import { siteConfig } from "@/lib/site-config";

export const linkStyle =
  "inline-flex items-center gap-2 py-2 font-bold text-primary underline underline-offset-4 hover:decoration-2";
export const headingStyle =
  "font-display text-3xl leading-tight tracking-tight sm:text-4xl";
export function DiscoveryIntro({
  eyebrow,
  heading,
  description,
  art,
  children,
}: {
  eyebrow: string;
  heading: string;
  description: string;
  art: string;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-border bg-[linear-gradient(175deg,var(--brand-apricot),#fff4d9_53%,#e4eedc)]">
      <MarketingContainer className="grid items-center gap-6 py-10 md:grid-cols-[1.45fr_1fr] lg:gap-16 lg:py-16">
        <div>
          <p className="fp-overline">{eyebrow}</p>
          <h1 className="mt-4 font-display text-[clamp(2.35rem,5.1vw,4.75rem)] leading-[1.02] tracking-[-0.042em] text-balance">
            {heading}
          </h1>
          <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-pretty">
            {description}
          </p>
          {children}
        </div>
        <picture className="contents">
          {art === "atlas-sm" && (
            <source
              type="image/avif"
              srcSet="/model/compact/atlas.avif"
              media="(max-width: 740px)"
            />
          )}
          <Image
            unoptimized
            fetchPriority="high"
            loading="eager"
            src={"/model/guide/" + art + ".webp"}
            height={380}
            width={460}
            alt=""
            className="mx-auto h-44 w-full object-contain md:h-72"
          />
        </picture>
      </MarketingContainer>
    </header>
  );
}

export type Destination = {
  href: string;
  title: string;
  detail?: string;
  note?: string;
};
export function ReadingList({ links }: { links: Destination[] }) {
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((link) => (
        <li key={link.href} className="border-b border-border">
          <Link
            href={link.href}
            prefetch={false}
            className="group flex h-full items-start justify-between gap-4 py-5"
          >
            <span className="min-w-0 wrap-anywhere">
              {link.note && (
                <span className="mb-2 block text-sm font-semibold text-muted-foreground">
                  {link.note}
                </span>
              )}
              <span className="block text-lg leading-snug font-bold text-primary underline-offset-4 group-hover:underline">
                {link.title}
              </span>
              {link.detail && (
                <span className="mt-2 block leading-relaxed">
                  {link.detail}
                </span>
              )}
            </span>
            <ArrowUpRight
              className="mt-1 shrink-0 text-primary"
              size={18}
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CollectionData({
  path,
  title,
  links,
}: {
  path: string;
  title: string;
  links: Destination[];
}) {
  const url = siteConfig.url;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        url: url + path,
        isPartOf: { "@id": url + "/#website" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: links.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.title,
            url: url + item.href,
          })),
        },
      }}
    />
  );
}
