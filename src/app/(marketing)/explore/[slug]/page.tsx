import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import { CollectionData } from "@/components/marketing/discovery";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import { Pager } from "@/components/field-guide/pagination";
import { createPublicMetadata } from "@/lib/public-metadata";
import { findCollection, highlights } from "@/lib/discovery";
import { collections } from "@/lib/discovery/registry";
import { findGuide } from "@/lib/discovery/guides";
import { getPageParam, getTotalPages } from "@/lib/pagination";
import s from "@/components/field-guide/register.module.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};
const size = 12;

async function getEntry({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!collections.some((c) => c.slug === slug)) notFound();
  const entry = await findCollection(slug);
  if (!entry) notFound();
  const current = getPageParam((await searchParams).page);
  const total = getTotalPages(entry.count, size);
  if (current > total) notFound();
  const path = `/explore/${entry.page.slug}` as const;
  const canonical = current === 1 ? path : (`${path}?page=${current}` as const);
  return { ...entry, current, total, path, canonical };
}

export async function generateMetadata(props: Props) {
  const { page, current, canonical } = await getEntry(props);
  return {
    ...createPublicMetadata({
      path: canonical,
      title: current === 1 ? page.title : page.title + " · Page " + current,
      description: page.context,
    }),
    ...(current > 1 ? { robots: { index: false, follow: true } } : {}),
  };
}

function Deadline({
  deadline,
  availabilityStatus,
}: {
  deadline: Date | null;
  availabilityStatus: string;
}) {
  const rolling = availabilityStatus === "ROLLING";
  if (!deadline)
    return (
      <span className={s.undated}>{rolling ? "Rolling" : "Check date"}</span>
    );
  const date = formatOfficialDeadline(deadline);
  const clock = date.split(" · ")[1];
  return (
    <time className={s.deadline} dateTime={deadline.toISOString()}>
      <span className="sr-only">Deadline {date}</span>
      <span aria-hidden>
        {deadline.toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        })}
      </span>
      <strong aria-hidden>{deadline.getUTCDate()}</strong>
      <span aria-hidden>{deadline.getUTCFullYear()}</span>
      {clock && <span aria-hidden>{clock}</span>}
    </time>
  );
}

export default async function ExploreSubject(props: Props) {
  const { page, hosts, count, related, current, total, path, canonical } =
    await getEntry(props);
  const skip = (current - 1) * size;
  const listings = await highlights(page, size, skip);
  if (!listings.length || (current === 1 && listings.length < page.minListings))
    notFound();
  const guide = findGuide(page.guide);
  const links = listings.map((row) => ({
    href: "/opportunities/" + encodeURIComponent(row.id),
    title: row.title,
  }));
  return (
    <>
      <CollectionData title={page.title} path={canonical} links={links} />
      <div className={"fp-studio " + s.register}>
        <header className={s.seal}>
          <div className={s.frame}>
            <Link className={s.back} href="/explore">
              <ArrowLeft size={18} aria-hidden />
              All opportunity collections
            </Link>
            <div className={s.intro}>
              <h1>{page.title}</h1>
              <p>{page.context}</p>
            </div>
          </div>
        </header>
        <div className={s.frame + " " + s.spread}>
          <section className={s.entries} id="listings">
            <h2>
              {count} listings from {hosts} hosts
            </h2>
            <p>
              {page.query.location
                ? "Only in-person and hybrid listings with a local site are included. "
                : ""}
              {page.query.grade
                ? "At least one listed grade matches this level. Age and school requirements can narrow eligibility. "
                : ""}
              Confirm dates, eligibility and any costs with the host.
            </p>
            <div className={s.legend}>
              <span>By nearest deadline</span>
              <span>
                {skip + 1}
                {listings.length > 1 && `–${skip + listings.length}`} of {count}
              </span>
            </div>
            <ol start={skip + 1}>
              {listings.map((row, i) => (
                <li key={row.id}>
                  <Link prefetch={false} href={links[i].href}>
                    <Deadline
                      deadline={row.deadline}
                      availabilityStatus={row.availabilityStatus}
                    />
                    <div>
                      <p className={s.org}>{row.organization.name}</p>
                      <h3>{row.title}</h3>
                      <p className={s.details}>
                        {[
                          row.location ?? row.city,
                          row.remoteType,
                          row.paidStatus,
                          row.availabilityStatus === "OPENING_SOON"
                            ? "Opening soon"
                            : row.availabilityStatus === "ROLLING" &&
                                row.deadline
                              ? "Rolling"
                              : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <ArrowUpRight size={20} aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
            <Pager
              label="Collection pages"
              current={current}
              total={total}
              path={path}
              anchor="#listings"
            />
          </section>
          <aside className={s.margin}>
            <section>
              <h2>A question for the host</h2>
              <p>“{page.ask}”</p>
              {guide && (
                <Link href={"/resources/" + guide.slug}>
                  <BookOpen size={19} aria-hidden /> {guide.title}
                </Link>
              )}
            </section>
            <Link className="fp-button" href="/opportunities">
              Search the full directory <ArrowRight size={17} aria-hidden />
            </Link>
          </aside>
        </div>
        <section className={s.related}>
          <div className={s.frame}>
            <h2>Continue exploring</h2>
            <ul>
              {[
                ...collections
                  .filter((c) => related.includes(c.slug))
                  .map((c) => ({ title: c.title, href: "/explore/" + c.slug })),
                { title: "All student field guides", href: "/resources" },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} prefetch={false}>
                    {item.title}
                    <ArrowRight size={19} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
