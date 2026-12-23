import Link from "next/link";
import { notFound } from "next/navigation";
import {
  DiscoveryIntro,
  CollectionData,
  ReadingList,
  headingStyle,
} from "@/components/marketing/discovery";
import {
  MarketingContainer,
  primaryButtonClass,
} from "@/components/marketing/page-shell";
import { createPublicMetadata } from "@/lib/public-metadata";
import { inventory } from "@/lib/discovery";

const title = "Explore healthcare opportunities by interest and location";
const description =
  "Find a place to start by comparing the work you want to do, the level you’re studying at and the places you can reach.";
export const metadata = createPublicMetadata({
  path: "/explore",
  title,
  description,
});

export default async function Explore() {
  const entries = await inventory();
  if (!entries.length) notFound();
  const groups = [
    "Experience",
    "Education level",
    "Funding and remote options",
    "States and Washington, DC",
  ]
    .map((heading, i) => ({
      heading,
      links: entries
        .filter(
          ({ page: { query: q } }) =>
            (q.location ? 3 : q.grade ? 1 : q.pay || q.mode ? 2 : 0) === i,
        )
        .map(({ page, ids, hosts }) => ({
          href: "/explore/" + page.slug,
          title: page.query.location?.name ?? page.title,
          detail: ids.size + " listings · " + hosts + " hosts",
        }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.links.length);
  return (
    <>
      <CollectionData
        title={title}
        path="/explore"
        links={groups.flatMap((g) => g.links)}
      />
      <DiscoveryIntro
        heading="Explore by interest and location"
        description={description}
        eyebrow="FP Discover"
        art="atlas-sm"
      >
        <Link className={primaryButtonClass + " mt-6"} href="/opportunities">
          Search all opportunities
        </Link>
      </DiscoveryIntro>
      <MarketingContainer className="space-y-12 py-12">
        {groups.map((group) => (
          <section key={group.heading}>
            <h2 className={headingStyle}>{group.heading}</h2>
            <ReadingList links={group.links} />
          </section>
        ))}
        <section>
          <h2 className={headingStyle}>Plan your next step</h2>
          <ReadingList
            links={[
              { href: "/resources", title: "Student field guides" },
              { href: "/programs", title: "Explore programs" },
              { href: "/chapters", title: "Join or start a chapter" },
              { href: "/events", title: "Events and recordings" },
            ]}
          />
        </section>
      </MarketingContainer>
    </>
  );
}
