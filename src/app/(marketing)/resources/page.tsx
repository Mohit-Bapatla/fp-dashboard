import { CollectionData } from "@/components/marketing/discovery";
import { Library } from "@/components/field-guide/library";
import { chapters } from "@/components/field-guide/shelf";
import { createPublicMetadata } from "@/lib/public-metadata";
import { guides } from "@/lib/discovery/guides";

const title = "Student guides to healthcare experience and applications";
const description =
  "Choose a first experience, write a research email or compare internship offers with practical examples and links to official guidance.";
export const metadata = createPublicMetadata({
  title,
  description,
  path: "/resources",
});

export default function Resources() {
  const groups = chapters.map(({ topics, ...chapter }) => ({
    ...chapter,
    links: guides
      .filter((g) => topics.includes(g.slug))
      .map((g) => ({
        title: g.title,
        href: "/resources/" + g.slug,
        detail: g.description,
      })),
  }));
  return (
    <>
      <CollectionData
        path="/resources"
        title={title}
        links={groups.flatMap((g) => g.links)}
      />
      <Library groups={groups} description={description} />
    </>
  );
}
