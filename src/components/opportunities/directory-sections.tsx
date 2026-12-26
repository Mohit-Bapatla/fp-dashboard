import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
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

const resources = [
  ["/explore", "Explore collections"],
  ["/opportunities/guides", "Opportunity guides"],
  ["/resources", "Application advice"],
  ["/share", "Share a collection"],
] as const;

function DirectoryLinks() {
  return (
    <nav aria-label="Opportunity resources">
      {resources.map(([href, title]) => (
        <Link key={href} href={href} prefetch={false}>
          {title} <ArrowRight size={14} aria-hidden />
        </Link>
      ))}
    </nav>
  );
}

export function DirectoryIntro() {
  return (
    <header className={styles.intro}>
      <div className={styles.container}>
        <EmphasizedHeading
          as="h1"
          before="Find your next healthcare"
          emphasis="experience."
        />
        <DirectoryLinks />
        <details>
          <summary>
            Guides and collections <ChevronDown size={16} aria-hidden />
          </summary>
          <DirectoryLinks />
        </details>
        <Image
          alt=""
          aria-hidden="true"
          src="/model/guide/registry-sm.webp"
          unoptimized
          width={425}
          height={170}
          loading="eager"
        />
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
    <div className={styles.empty}>
      <Image
        src="/model/guide/mentorship.webp"
        width={140}
        height={126}
        unoptimized
        alt=""
      />
      <div>
        <h3 className="text-balance font-display text-3xl tracking-tight">
          {filtered
            ? "No opportunities match these filters"
            : "No public listings are open right now"}
        </h3>
        <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
          {filtered
            ? "Try a shorter search or remove a filter to see more results."
            : "New listings appear here once Future Physicians verifies them and the host opens them for students."}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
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
