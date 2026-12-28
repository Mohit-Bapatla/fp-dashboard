import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  buildPageHref,
  getPageParam,
  getPagination,
  getTotalPages,
} from "@/lib/pagination";

type StaffList = "contacts" | "partners" | "outreach" | "tasks";

export function staffListNavigation(
  list: StaffList,
  page: number,
  values: Record<string, string>,
) {
  const pathname = `/dashboard/staff/${list}`;
  const filters = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== ""),
  );
  return {
    pathname,
    filters,
    redirectTo: buildPageHref({ page, pathname, searchParams: filters }),
  };
}

// Placement choices contain student details. Keep the original bounded window
// and active-only scope, with navigation independent of the task page.
export function placementChoices(
  raw: string | string[] | undefined,
  total: number,
) {
  const size = 100;
  const totalPages = getTotalPages(total, size);
  const { page, skip, take } = getPagination(
    Math.min(getPageParam(raw), totalPages),
    size,
  );
  return {
    total,
    totalPages,
    page,
    range: { skip, take },
    param: page > 1 ? String(page) : "",
  };
}

export function PlacementChoiceNavigation({
  choices,
  filters,
  pathname,
  page,
}: {
  choices: ReturnType<typeof placementChoices>;
  filters: Record<string, string>;
  pathname: string;
  page: number;
}) {
  if (choices.totalPages <= 1) return null;

  function href(next: number) {
    const searchParams = { ...filters };
    if (next === 1) delete searchParams.placementPage;
    else searchParams.placementPage = String(next);
    return (
      buildPageHref({ pathname, page, searchParams }) + "#placement-choices"
    );
  }

  return (
    <nav
      id="placement-choices"
      aria-label="Placement request choices"
      className="workspace-panel flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <div>
        <p className="font-semibold">
          Placement requests {choices.range.skip + 1}–
          {Math.min(choices.range.skip + choices.range.take, choices.total)} of{" "}
          {choices.total.toLocaleString("en-US")}
        </p>
        <p className="mt-1 text-muted-foreground">
          Choose a set of requests before editing a task. Changing sets reloads
          the form.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {choices.page > 1 && (
          <Link
            className="workspace-secondary"
            prefetch={false}
            href={href(choices.page - 1)}
          >
            <ChevronLeft size={16} aria-hidden /> Previous requests
          </Link>
        )}
        {choices.page < choices.totalPages && (
          <Link
            className="workspace-secondary"
            prefetch={false}
            href={href(choices.page + 1)}
          >
            Next requests <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </nav>
  );
}
