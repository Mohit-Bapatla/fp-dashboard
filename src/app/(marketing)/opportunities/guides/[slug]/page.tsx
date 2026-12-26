import Link from "next/link";
import { ArrowLeft, BookOpen, ArrowRight } from "lucide-react";
import { Pager } from "@/components/field-guide/pagination";
import s from "@/components/field-guide/advice.module.css";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPageParam } from "@/lib/pagination";
import { guides, minListings } from "@/lib/public/guides";
import {
  getGuidePage,
  publicOpportunityPageSize,
} from "@/lib/public/opportunities";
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
      title:
        guide.title +
        " · Application guide" +
        (page > 1 ? " · Page " + page : ""),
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
    <div className={"fp-studio " + s.guides}>
      <header className={s.subject}>
        <div className={s.frame}>
          <Link href="/opportunities/guides" className={s.textLink}>
            <ArrowLeft size={18} aria-hidden /> All guides
          </Link>
          <div className={s.spread}>
            <div>
              <h1>{guide.title}</h1>
              <p>{guide.intro}</p>
            </div>
            <aside>
              <h2>
                <BookOpen size={19} aria-hidden />
                Before you apply
              </h2>
              <p>{guide.tip}</p>
            </aside>
          </div>
        </div>
      </header>
      <div className={s.frame + " " + s.current} id="current">
        <div className={s.toolbar}>
          <h2>
            {totalCount} current {totalCount === 1 ? "listing" : "listings"}
          </h2>
          <CopyLink path={path} />
          <Link href="/share" className={s.textLink}>
            Build a shortlist <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
        {!items.length && (
          <p className={s.empty}>
            Check back for new listings or{" "}
            <Link className={s.textLink} href="/opportunities">
              search the directory
            </Link>
            .
          </p>
        )}
        <PublicList
          items={items}
          guideStart={(page - 1) * publicOpportunityPageSize + 1}
          indexed={page === 1 && totalCount >= minListings}
        />
        <Pager
          path={path}
          anchor="#current"
          label="Guide pages"
          current={page}
          total={totalPages}
        />
      </div>
    </div>
  );
}
