import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buildPageHref } from "@/lib/pagination";

export function PaginationControls({
  page,
  pageKey,
  anchor,
  label = "Pagination",
  pathname,
  searchParams,
  totalCount,
  totalPages,
}: {
  page: number;
  pageKey?: string;
  anchor?: string;
  label?: string;
  pathname: string;
  searchParams: Record<string, string>;
  totalCount: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm text-muted-foreground"
    >
      <p>
        Page <strong className="text-foreground">{page}</strong> of {totalPages}{" "}
        · {totalCount.toLocaleString("en-US")} total
      </p>
      <div className="flex flex-wrap gap-2">
        {[-1, 1].map((step) => {
          const next = page + step;
          const label = step < 0 ? "Previous" : "Next";
          const content = (
            <>
              {step < 0 && <ChevronLeft aria-hidden size={16} />}
              {label}
              {step > 0 && <ChevronRight aria-hidden size={16} />}
            </>
          );
          return next < 1 || next > totalPages ? (
            <span
              aria-disabled="true"
              className="workspace-secondary"
              key={label}
            >
              {content}
            </span>
          ) : (
            <Link
              className="workspace-secondary"
              href={buildPageHref({
                page: next,
                pathname,
                searchParams,
                pageKey,
                anchor,
              })}
              key={label}
              prefetch={false}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
