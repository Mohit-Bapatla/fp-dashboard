import { ArrowLeft, ArrowRight, SearchX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  directoryHref,
  directoryParams,
  directoryPath,
  type DirectoryFilters,
  type DirectoryScope,
} from "@/lib/student/opportunity-filters";
import styles from "./directory.module.css";

export function DirectoryIntro() {
  return (
    <header className={styles.intro}>
      <div className={styles.container}>
        <div>
          <p className={styles.eyebrow}>FP Discover · Opportunity directory</p>
          <h1>
            Find your next <br />
            healthcare <em>experience.</em>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 text-sm font-bold text-primary">
            <Link
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              href="/opportunities/guides"
            >
              Browse guides
            </Link>
            <Link
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              href="/share"
            >
              Share a collection
            </Link>
          </div>
        </div>
        <picture>
          <source
            type="image/avif"
            media="(max-width: 740px)"
            srcSet="/model/compact/cardfile.avif"
            width={272}
            height={179}
          />
          <source
            type="image/avif"
            media="(min-width: 741px)"
            srcSet="/model/compact/atlas.avif"
          />
          <source
            media="(max-width: 740px)"
            srcSet="/model/guide/cardfile-sm.webp"
            width={440}
            height={290}
          />
          <Image
            alt=""
            src="/model/guide/atlas-sm.webp"
            unoptimized
            width={730}
            height={270}
            loading="eager"
          />
        </picture>
      </div>
    </header>
  );
}

export function DirectoryEmpty({
  filtered,
  scope,
  children,
}: {
  filtered: boolean;
  scope: DirectoryScope;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-muted/65 px-4 py-10 text-center sm:py-16">
      <SearchX aria-hidden="true" className="size-8 text-primary" />
      <h3 className="mt-4 text-balance font-display text-3xl tracking-tight">
        {filtered
          ? "No opportunities match these filters"
          : "No public listings are open right now"}
      </h3>
      <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
        {filtered
          ? "Try a shorter search or remove a filter to see more results."
          : "New listings appear here once Future Physicians verifies them and the host opens them for students."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {filtered ? (
          <Link
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
            href={directoryPath(scope)}
            prefetch={false}
          >
            Reset filters
          </Link>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function DirectoryPagination({
  filters,
  page,
  totalPages,
  scope,
}: {
  filters: DirectoryFilters;
  page: number;
  totalPages: number;
  scope: DirectoryScope;
}) {
  if (totalPages <= 1) return null;
  const href = (position: number) =>
    directoryHref(
      directoryPath(scope),
      directoryParams(filters, position, scope),
    ) + "#directory-results";
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const positions = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => start + i,
  );
  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      <p>
        Page {page} of {totalPages}
      </p>
      <div>
        {page > 1 ? (
          <Link href={href(page - 1)} prefetch={false} rel="prev">
            <ArrowLeft size={16} aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span aria-disabled="true">Previous</span>
        )}
        {positions.map((position) =>
          position === page ? (
            <span
              key={position}
              aria-current="page"
              className={styles.pageNumber}
            >
              {position}
            </span>
          ) : (
            <Link
              key={position}
              href={href(position)}
              className={styles.pageNumber}
              prefetch={false}
              aria-label={`Page ${position}`}
            >
              {position}
            </Link>
          ),
        )}
        {page < totalPages ? (
          <Link href={href(page + 1)} prefetch={false} rel="next">
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <span aria-disabled="true">Next</span>
        )}
      </div>
    </nav>
  );
}
