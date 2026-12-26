import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ArrowRight, ArrowUp } from "lucide-react";
import { Contents } from "@/components/field-guide/contents";
import { ArticleArt } from "@/components/field-guide/article-art";
import { chapterFor } from "@/components/field-guide/shelf";
import s from "@/components/field-guide/article.module.css";
import { JsonLd } from "@/components/marketing/json-ld";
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
  const listings = entry ? await highlights(entry.page, 3).catch(() => []) : [];
  return (
    <section>
      <h2>Related opportunities</h2>
      {listings.length > 0 && (
        <ul>
          {listings.map((listing) => (
            <li key={listing.id}>
              <Link
                href={"/opportunities/" + encodeURIComponent(listing.id)}
                prefetch={false}
              >
                <span>
                  {listing.title}
                  <small>{listing.organization.name}</small>
                </span>
                <ArrowRight size={19} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {entry && listings.length ? (
        <Link className={s.link} href={"/explore/" + slug}>
          {entry.page.title} <ArrowRight size={18} aria-hidden />
        </Link>
      ) : (
        <Link className={s.link} href="/opportunities">
          Browse healthcare opportunities <ArrowRight size={18} aria-hidden />
        </Link>
      )}
    </section>
  );
}

export default async function Article(props: Props) {
  const article = await getArticle(props);
  const chapter = chapterFor(article.slug);
  const sections = article.sections.map((section, index) => ({
    ...section,
    id: "part-" + (index + 1),
  }));
  const outline = [
    ...sections.map(({ heading, id }) => ({ id, title: heading })),
    { id: "sources", title: "Sources and further reading" },
  ];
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
      <div className={"fp-studio " + s.article}>
        <article>
          <header className={s.cover} id="guide">
            <div className={s.frame}>
              <div>
                <div className={s.trail}>
                  <Link href="/resources">
                    <ArrowLeft size={17} aria-hidden /> Student field guides
                  </Link>
                  {chapter && (
                    <>
                      <span aria-hidden> / </span>
                      <Link href={"/resources#" + chapter.id}>
                        {chapter.label}
                      </Link>
                    </>
                  )}
                </div>
                <h1>{article.title}</h1>
                <p className={s.standfirst}>{article.description}</p>
                <div className={s.byline}>
                  <strong>By {siteConfig.name}</strong>
                  {article.published && (
                    <span>Published {date(article.published)}</span>
                  )}
                  <span>Last reviewed {date(article.reviewed)}</span>
                </div>
              </div>
              <div className={s.spot}>
                <ArticleArt slug={article.slug} />
              </div>
            </div>
          </header>
          <div className={s.frame + " " + s.body}>
            <Contents items={outline} />
            <div className={s.reading}>
              {sections.map((section) => (
                <section key={section.id} id={section.id} tabIndex={-1}>
                  <h2>{section.heading}</h2>
                  {section.text.startsWith("“") &&
                  section.text.endsWith("”") ? (
                    <blockquote>
                      {section.text.split("\n\n").map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </blockquote>
                  ) : (
                    <p>{section.text}</p>
                  )}
                  {section.example && (
                    <dl className={s.worked}>
                      <div>
                        <dt>Original</dt>
                        <dd>{section.example.original}</dd>
                      </div>
                      <div>
                        <dt>Revised</dt>
                        <dd>{section.example.revision}</dd>
                      </div>
                    </dl>
                  )}
                </section>
              ))}
              <section className={s.sources} id="sources" tabIndex={-1}>
                <h2>Sources and further reading</h2>
                <ul>
                  {article.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} className={s.link}>
                        {source.title}
                        <ArrowUpRight size={17} aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </article>
        <div className={s.after}>
          <div className={s.frame}>
            <Examples slug={article.collection} />
            <section>
              <h2>Read next</h2>
              <ul>
                {guides
                  .filter((g) => article.related.includes(g.slug))
                  .map((g) => (
                    <li key={g.slug}>
                      <Link href={"/resources/" + g.slug} prefetch={false}>
                        {g.title}
                        <ArrowRight size={19} aria-hidden />
                      </Link>
                    </li>
                  ))}
                <li>
                  <Link href="/explore">
                    Explore opportunity collections{" "}
                    <ArrowRight size={19} aria-hidden />
                  </Link>
                </li>
              </ul>
              <a href="#guide" className={s.link}>
                Back to the top <ArrowUp size={18} aria-hidden />
              </a>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
