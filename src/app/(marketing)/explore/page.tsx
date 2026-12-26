import { notFound } from "next/navigation";
import { Atlas } from "@/components/field-guide/atlas";
import { CollectionData } from "@/components/marketing/discovery";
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
    ["Experience", "Experience"],
    ["Education level", "Education level"],
    ["Funding and remote options", "Pay & remote"],
    ["States and Washington, DC", "Location"],
  ]
    .map(([heading, label], i) => ({
      heading,
      label,
      links: entries
        .filter(
          ({ page: { query: q } }) =>
            (q.location ? 3 : q.grade ? 1 : q.pay || q.mode ? 2 : 0) === i,
        )
        .map(({ page, ids, hosts }) => ({
          title: page.query.location?.name ?? page.title,
          code: page.query.location?.code,
          href: "/explore/" + page.slug,
          count: ids.size,
          hosts,
        }))
        .sort((a, b) => a.title.localeCompare(b.title, "en-US")),
    }))
    .filter((group) => group.links.length);
  return (
    <>
      <CollectionData
        path="/explore"
        title={title}
        links={groups.flatMap((g) => g.links)}
      />
      <Atlas groups={groups} description={description} />
    </>
  );
}
