import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { createPublicMetadata } from "@/lib/public-metadata";
import { liveGuides } from "@/lib/public/guide-counts";
import { Advice } from "@/components/field-guide/advice";
import { CollectionData } from "@/components/marketing/discovery";
import s from "@/components/field-guide/advice.module.css";

const title = "Healthcare opportunity guides";
export const metadata = createPublicMetadata({
  title,
  description:
    "Browse handpicked topics by grade, funding, discipline and location. Compare current FP Discover listings.",
  path: "/opportunities/guides",
});

export default async function Guides() {
  const guides = await liveGuides();
  const topics = guides.map(({ title, slug, intro, count, tip }) => ({
    title,
    slug,
    intro,
    count,
    tip,
  }));
  return (
    <div className={"fp-studio " + s.guides}>
      <CollectionData
        path="/opportunities/guides"
        title={title}
        links={topics.map((g) => ({
          title: g.title,
          href: "/opportunities/guides/" + g.slug,
        }))}
      />
      <div className={s.frame}>
        <header className={s.heading}>
          <EmphasizedHeading
            as="h1"
            before="Healthcare"
            emphasis="opportunity guides"
          />
          <div>
            <p>
              Each guide brings together current listings and questions to ask
              before you apply. A listing can appear in more than one guide.
            </p>
            <div className={s.links}>
              <Link className="fp-button" href="/opportunities">
                All opportunities <ArrowRight size={17} aria-hidden />
              </Link>
              <Link className={s.textLink} href="/share">
                <Plus size={18} aria-hidden /> Create a collection
              </Link>
            </div>
          </div>
        </header>
        <Advice topics={topics} />
      </div>
    </div>
  );
}
