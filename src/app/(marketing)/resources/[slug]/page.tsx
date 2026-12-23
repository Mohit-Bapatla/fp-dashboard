import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ReadingList,
  linkStyle,
  headingStyle,
} from "@/components/marketing/discovery";
import { JsonLd } from "@/components/marketing/json-ld";
import { MarketingContainer } from "@/components/marketing/page-shell";
import { createPublicMetadata } from "@/lib/public-metadata";
import { siteConfig } from "@/lib/site-config";
import { findGuide, guides } from "@/lib/discovery/guides";
import { findCollection, highlights } from "@/lib/discovery";

type Props = { params: Promise<{ slug: string }> };
async function getArticle({ params }: Props) {
  const article = findGuide((await params).slug);
  if (!article) notFound();
  return article;
}

export async function generateMetadata(props: Props) {
  const { slug, title, description, published, reviewed } =
    await getArticle(props);
  const metadata = createPublicMetadata({
    title,
    description,
    path: `/resources/${slug}`,
  });
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article" as const,
      publishedTime: published,
      modifiedTime: reviewed,
    },
  };
}

function date(day: string) {
  return (
    <time dateTime={day}>
      {new Date(day).toLocaleDateString("en-US", {
        timeZone: "UTC",
        dateStyle: "long",
      })}
    </time>
  );
}

async function Examples({ slug }: { slug: string }) {
  // The article and citations are still useful when live inventory is unavailable.
  const entry = await findCollection(slug).catch(() => undefined);
  if (!entry)
    return (
      <Link className={linkStyle} href="/opportunities">
        Browse healthcare opportunities
      </Link>
    );
  const listings = await highlights(entry.page, 3).catch(() => []);
  if (!listings.length)
    return (
      <Link className={linkStyle} href="/opportunities">
        Browse healthcare opportunities
      </Link>
    );
  return (
    <section>
      <h2 className={headingStyle}>Related opportunities</h2>
      <ReadingList
        links={listings.map((r) => ({
          title: r.title,
          detail: r.organization.name,
          href: "/opportunities/" + encodeURIComponent(r.id),
        }))}
      />
      <Link className={linkStyle + " mt-4"} href={"/explore/" + slug}>
        {entry.page.title}
      </Link>
    </section>
  );
}

export default async function Article(props: Props) {
  const article = await getArticle(props);
  const publisher = { "@id": siteConfig.url + "/#organization" };
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.description,
          datePublished: article.published,
          dateModified: article.reviewed,
          author: publisher,
          publisher,
          mainEntityOfPage: siteConfig.url + "/resources/" + article.slug,
          citation: article.sources.map((s) => s.url),
        }}
      />
      <article>
        <header className="border-b border-border bg-[var(--brand-apricot)] py-9 sm:py-14">
          <MarketingContainer>
            <div className="mx-auto max-w-3xl">
              <Link href="/resources" className={linkStyle}>
                Student field guides
              </Link>
              <h1 className="mt-4 font-display text-[clamp(2.35rem,5.1vw,4.3rem)] leading-[1.04] tracking-[-0.04em] text-balance">
                {article.title}
              </h1>
              <p className="mt-4 text-lg leading-relaxed">
                {article.description}
              </p>
              <p className="mt-5 text-sm leading-relaxed">
                By {siteConfig.name}
                {article.published && (
                  <> · Published {date(article.published)}</>
                )}{" "}
                · Last reviewed {date(article.reviewed)}
              </p>
            </div>
          </MarketingContainer>
        </header>
        <MarketingContainer>
          <div className="mx-auto max-w-3xl space-y-9 py-10 sm:py-14">
            {article.sections.map((section) => (
              <section key={section.heading}>
                <h2 className={headingStyle}>{section.heading}</h2>
                <p className="mt-3 text-lg leading-relaxed text-pretty">
                  {section.text}
                </p>
              </section>
            ))}
            <section className="rounded-3xl bg-[#e7efdf] p-6 sm:p-8">
              <h2 className="fp-overline">Sources and further reading</h2>
              <ul className="mt-2">
                {article.sources.map((s) => (
                  <li key={s.url}>
                    <a className={linkStyle} href={s.url}>
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </MarketingContainer>
      </article>
      <MarketingContainer className="space-y-10 border-t border-border py-10 sm:py-14">
        <Examples slug={article.collection} />
        <section>
          <h2 className={headingStyle}>Read next</h2>
          <ReadingList
            links={[
              ...guides
                .filter((a) => article.related.includes(a.slug))
                .map((a) => ({ title: a.title, href: "/resources/" + a.slug })),
              { title: "Explore opportunity collections", href: "/explore" },
            ]}
          />
        </section>
      </MarketingContainer>
    </>
  );
}
