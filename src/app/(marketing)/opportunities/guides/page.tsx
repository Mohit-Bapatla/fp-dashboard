import Link from "next/link";
import { createPublicMetadata } from "@/lib/public-metadata";
import { liveGuides } from "@/lib/public/guide-counts";

export const metadata = createPublicMetadata({
  title: "Healthcare opportunity guides",
  description:
    "Browse handpicked topics by grade, funding, discipline and location. Compare current FP Discover listings.",
  path: "/opportunities/guides",
});
export default async function Guides() {
  const guides = await liveGuides();
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <p className="fp-overline">FP Discover</p>
      <h1 className="my-4 font-display text-5xl tracking-tight">
        Healthcare opportunity guides
      </h1>
      <p className="mb-8 max-w-prose">
        Each guide brings together current listings and questions to ask before
        you apply. A listing can appear in more than one guide.
      </p>
      {guides.map((g) => (
        <article key={g.slug} className="border-t border-primary/25 py-6">
          <h2 className="font-display text-3xl">
            <Link
              prefetch={false}
              className="text-primary hover:underline"
              href={"/opportunities/guides/" + g.slug}
            >
              {g.title} →
            </Link>
          </h2>
          <p className="mt-2 max-w-prose">{g.intro}</p>
        </article>
      ))}
      {!guides.length && <p>No guides have enough current listings yet.</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <Link className="fp-button" href="/opportunities">
          All opportunities
        </Link>
        <Link className="fp-button fp-button-secondary" href="/share">
          Create a collection
        </Link>
      </div>
    </div>
  );
}
