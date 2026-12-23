import Link from "next/link";
import {
  DiscoveryIntro,
  ReadingList,
  CollectionData,
  headingStyle,
} from "@/components/marketing/discovery";
import {
  MarketingContainer,
  primaryButtonClass,
} from "@/components/marketing/page-shell";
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
  const groups = [
    {
      heading: "Choose an experience",
      topics: [
        "high-school",
        "compare-careers",
        "clinical-experience",
        "hospital-volunteering",
        "shadow-a-doctor",
      ],
    },
    {
      heading: "Find a research team",
      topics: [
        "first-research",
        "community-college",
        "email-a-professor",
        "research-interview",
        "remote-research",
      ],
    },
    {
      heading: "Apply and compare offers",
      topics: [
        "applications",
        "recommendations",
        "research-resume",
        "deadlines",
        "paid-internships",
        "summer-costs",
      ],
    },
  ].map(({ heading, topics }) => ({
    heading,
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
      <DiscoveryIntro
        eyebrow="Future Physicians"
        heading="Student field guides"
        description={description}
        art="shelf-sm"
      >
        <Link className={primaryButtonClass + " mt-6"} href="/explore">
          Explore opportunity collections
        </Link>
      </DiscoveryIntro>
      <MarketingContainer className="space-y-12 py-12">
        {groups.map((g) => (
          <section key={g.heading}>
            <h2 className={headingStyle}>{g.heading}</h2>
            <ReadingList links={g.links} />
          </section>
        ))}
      </MarketingContainer>
    </>
  );
}
