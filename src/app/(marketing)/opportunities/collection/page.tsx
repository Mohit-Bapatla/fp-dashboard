import Link from "next/link";
import { PublicList } from "@/components/opportunities/public-list";
import { collectionIds } from "@/lib/public/collections";
import { getPublicCollection } from "@/lib/public/opportunities";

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
  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <p className="fp-overline">FP Discover · Shared collection</p>
      <h1 className="my-4 font-display text-5xl tracking-tight">
        Healthcare shortlist
      </h1>
      <p className="mb-5 max-w-prose">
        {items.length
          ? "Check each host’s eligibility and deadlines. This shortlist comes from the person who shared it."
          : "There are no current public opportunities on this list. Some may have closed."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link className="fp-button" href="/opportunities">
          Explore all opportunities
        </Link>
        <Link
          className="fp-button fp-button-secondary"
          href={"/share?items=" + items.map((i) => i.id).join(",")}
        >
          Make your own list
        </Link>
      </div>
      <PublicList items={items} />
    </div>
  );
}
