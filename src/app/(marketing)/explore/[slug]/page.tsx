import { notFound } from "next/navigation";
import Link from "next/link";
import {
  DiscoveryIntro,
  CollectionData,
  ReadingList,
  linkStyle,
  headingStyle,
} from "@/components/marketing/discovery";
import { MarketingContainer } from "@/components/marketing/page-shell";
import { createPublicMetadata } from "@/lib/public-metadata";
import { findCollection, highlights } from "@/lib/discovery";
import { collections } from "@/lib/discovery/registry";
import { findGuide } from "@/lib/discovery/guides";

type Props = { params: Promise<{ slug: string }> };

async function getEntry({ params }: Props) {
  const { slug } = await params;
  if (!collections.some((c) => c.slug === slug)) notFound();
  const entry = await findCollection(slug);
  if (!entry) notFound();
  return entry;
}
export async function generateMetadata(props: Props) {
  const { page } = await getEntry(props);
  return createPublicMetadata({
    path: `/explore/${page.slug}`,
    title: page.title,
    description: page.context,
  });
}

export default async function ExploreSubject(props: Props) {
  const { page, ids, hosts, related } = await getEntry(props);
  const listings = await highlights(page);
  if (listings.length < page.minListings) notFound();
  const links = listings.map((row) => ({
    href: "/opportunities/" + encodeURIComponent(row.id),
    title: row.title,
    note: row.organization.name,
    detail: [
      row.location ?? row.city,
      row.remoteType,
      row.paidStatus,
      row.availabilityStatus === "OPENING_SOON"
        ? "Opening soon"
        : row.availabilityStatus === "ROLLING"
          ? "Rolling"
          : null,
      row.deadline
        ? "Deadline " +
          row.deadline.toLocaleDateString("en-US", {
            timeZone: "UTC",
            dateStyle: "medium",
          })
        : null,
    ]
      .filter(Boolean)
      .join(" · "),
  }));
  const guide = findGuide(page.guide);
  const art = page.query.location
    ? "atlas-sm"
    : page.query.type?.toLowerCase() === "event"
      ? "event"
      : (page.query.type?.toLowerCase() ?? "cardfile-sm");
  return (
    <>
      <CollectionData
        title={page.title}
        path={"/explore/" + page.slug}
        links={links}
      />
      <DiscoveryIntro
        eyebrow="FP Discover"
        heading={page.title}
        description={page.context}
        art={art}
      >
        <Link className={linkStyle + " mt-3"} href="/explore">
          All opportunity collections
        </Link>
      </DiscoveryIntro>
      <MarketingContainer className="space-y-10 py-10 md:py-14">
        <section>
          <h2 className={headingStyle}>
            {ids.size} listings from {hosts} hosts
          </h2>
          <p className="mt-3 max-w-3xl leading-7">
            {page.query.location
              ? "Only in-person and hybrid listings with a local site are included. "
              : ""}
            {page.query.grade
              ? "At least one listed grade matches this level. Age and school requirements can narrow eligibility. "
              : ""}
            {listings.length < ids.size
              ? "These " +
                listings.length +
                " examples are ordered by the nearest stated deadline. "
              : ""}
            Confirm dates, eligibility and any costs with the host.
          </p>
          <ReadingList links={links} />
          <Link className={linkStyle + " mt-4"} href="/opportunities">
            Search the full directory
          </Link>
        </section>
        <aside className="rounded-3xl bg-[#e7efdf] p-6 sm:p-9">
          <h2 className="fp-overline">A question for the host</h2>
          <p className={headingStyle + " mt-3 max-w-3xl"}>“{page.ask}”</p>
          {guide && (
            <Link
              className={linkStyle + " mt-4"}
              href={"/resources/" + guide.slug}
            >
              {guide.title}
            </Link>
          )}
        </aside>
        <section>
          <h2 className={headingStyle}>Continue exploring</h2>
          <ReadingList
            links={[
              ...collections
                .filter((c) => related.includes(c.slug))
                .map((c) => ({ title: c.title, href: "/explore/" + c.slug })),
              { title: "All student field guides", href: "/resources" },
            ]}
          />
        </section>
      </MarketingContainer>
    </>
  );
}
