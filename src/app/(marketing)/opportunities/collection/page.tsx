import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import Link from "next/link";
import { ArrowDown, ArrowRight, PencilLine } from "lucide-react";
import { PublicList } from "@/components/opportunities/public-list";
import { ModelImage } from "@/components/campus/model-image";
import { collectionIds } from "@/lib/public/collections";
import { getPublicCollection } from "@/lib/public/opportunities";
import s from "@/components/opportunities/shortlist.module.css";

export const metadata = {
  title: "Shared healthcare opportunities",
  description:
    "A shortlist of current public healthcare programs on FP Discover.",
  robots: { index: false, follow: false },
};
export default async function Collection({
  searchParams,
}: {
  searchParams: Promise<{ items?: string | string[] }>;
}) {
  const ids = collectionIds((await searchParams).items);
  const items = await getPublicCollection(ids);
  const actions = (
    <div className={s.recipientLinks}>
      <Link
        className={!items.length ? "fp-button" : undefined}
        href="/opportunities"
      >
        Explore all opportunities <ArrowRight size={17} aria-hidden />
      </Link>
      <Link href={"/share?items=" + items.map((i) => i.id).join(",")}>
        <PencilLine aria-hidden size={17} />
        Make your own list
      </Link>
    </div>
  );
  return (
    <div className={"fp-studio " + s.shortlist}>
      <div className={s.recipient}>
        <header className={s.frame}>
          <div>
            <p className={s.eyebrow}>Shared collection</p>
            <EmphasizedHeading
              as="h1"
              before="Healthcare"
              emphasis="shortlist"
            />
            <p>
              {items.length
                ? "Check each host’s eligibility and deadlines. This shortlist comes from the person who shared it."
                : "There are no current public opportunities on this list. Some may have closed."}
            </p>
            {items.length > 0 && items.length < ids.length && (
              <p>Some shared listings are no longer available.</p>
            )}
            {items.length ? (
              <a className="fp-button mt-6" href="#shared-opportunities">
                {items.length === 1
                  ? "View the opportunity"
                  : "View " + items.length + " opportunities"}
                <ArrowDown size={17} aria-hidden />
              </a>
            ) : (
              actions
            )}
          </div>
          <ModelImage
            src="/model/atelier/portfolio-sm.webp"
            alt=""
            width={583}
            height={389}
            loading="eager"
          />
        </header>
      </div>
      {items.length > 0 && (
        <section className={s.frame + " " + s.chosen}>
          <h2 id="shared-opportunities" tabIndex={-1}>
            {items.length} current{" "}
            {items.length === 1 ? "opportunity" : "opportunities"}
          </h2>
          <PublicList items={items} />
          {actions}
        </section>
      )}
    </div>
  );
}
