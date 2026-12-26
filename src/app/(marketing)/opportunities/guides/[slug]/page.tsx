import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPageParam } from "@/lib/pagination";
import { guides, minListings } from "@/lib/public/guides";
import { getGuidePage } from "@/lib/public/opportunities";
import { createPublicMetadata } from "@/lib/public-metadata";
import { PublicList } from "@/components/opportunities/public-list";
import { CopyLink } from "@/components/opportunities/share-tools";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};
const load = cache(async (slug: string, page: number) => {
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  const result = await getGuidePage(guide, page);
  if (page > result.totalPages) notFound();
  return { guide, ...result };
});
async function read({ params, searchParams }: Props) {
  const { slug } = await params;
  const page = getPageParam((await searchParams).page);
  const path = `/opportunities/guides/${slug}` as const;
  return { path, page, ...(await load(slug, page)) };
}

export async function generateMetadata(props: Props) {
  const { path, page, guide, totalCount } = await read(props);
  return {
    ...createPublicMetadata({
      title: guide.title,
      description: guide.intro,
      path: page === 1 ? path : `${path}?page=${page}`,
    }),
    robots: { index: page === 1 && totalCount >= minListings, follow: true },
  };
}
export default async function Guide(props: Props) {
  const { path, page, guide, items, totalCount, totalPages } =
    await read(props);
  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Link
        className="font-bold text-primary underline"
        href="/opportunities/guides"
      >
        ← All guides
      </Link>
      <h1 className="mt-6 mb-4 max-w-4xl font-display text-5xl tracking-tight text-balance">
        {guide.title}
      </h1>
      <p className="max-w-prose leading-7">{guide.intro}</p>
      <p className="my-4 max-w-prose rounded-2xl bg-muted p-4">
        <strong>Before applying · </strong>
        {guide.tip}
      </p>
      <div className="flex flex-wrap items-center gap-x-6">
        <strong>
          {totalCount} current {totalCount === 1 ? "listing" : "listings"}
        </strong>
        <CopyLink path={path} />
      </div>
      {!items.length && (
        <p>
          Check back for new listings or{" "}
          <Link className="underline" href="/opportunities">
            search the directory
          </Link>
          .
        </p>
      )}
      <PublicList
        items={items}
        indexed={page === 1 && totalCount >= minListings}
      />
      {totalPages > 1 && (
        <nav
          aria-label="Guide pages"
          className="flex flex-wrap items-center gap-4"
        >
          {page > 1 && (
            <Link
              className="fp-button fp-button-secondary"
              href={page === 2 ? path : path + "?page=" + (page - 1)}
            >
              Previous
            </Link>
          )}
          Page {page} of {totalPages}
          {page < totalPages && (
            <Link className="fp-button" href={path + "?page=" + (page + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
