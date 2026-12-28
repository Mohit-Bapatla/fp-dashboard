import type {
  ApplicationMethod,
  OpportunityAvailabilityStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import { getPageParam } from "@/lib/pagination";
import { gradeLevelCodes } from "@/lib/matching/grade-levels";
import type { EligibilityCategory } from "@/lib/matching/opportunity-eligibility";
import type {
  PublicOpportunityFilterOptions,
  PublicOpportunityQuery,
} from "@/lib/public/opportunities";

export const studentOpportunityTypeOptions = [
  "INTERNSHIP",
  "SHADOWING",
  "RESEARCH",
  "VOLUNTEERING",
  "MENTORSHIP",
  "EVENT",
  "PROGRAM",
] as const satisfies readonly OpportunityType[];

export const publicOpportunitySortOptions = [
  "newest",
  "deadline",
  "recently-verified",
  "relevance",
] as const;
export const studentOpportunitySortOptions = [
  "recent",
  "deadline",
  "best-fit",
  "relevance",
] as const;
export const publicOpportunityDeadlineOptions = [
  "30-days",
  "60-days",
  "90-days",
  "rolling",
] as const;

const applicationMethods = [
  "EXTERNAL_PORTAL",
  "FP_INTERNAL",
  "FP_REFERRAL",
] as const satisfies readonly ApplicationMethod[];
const availabilityStatuses = [
  "OPEN",
  "OPENING_SOON",
  "ROLLING",
] as const satisfies readonly OpportunityAvailabilityStatus[];
const eligibilityCategories = [
  "STRONG_MATCH",
  "POSSIBLE_MATCH",
  "NOT_ELIGIBLE",
] as const satisfies readonly EligibilityCategory[];

export type DirectoryScope = "student" | "public";
export type DirectorySearchParams = Record<
  string,
  string | string[] | undefined
>;
export type DirectoryFilters = ReturnType<typeof getDirectoryFilters>;

export function directoryPath(scope: DirectoryScope) {
  return scope === "student"
    ? "/dashboard/student/opportunities"
    : "/opportunities";
}

function getParam(searchParams: DirectorySearchParams, key: string) {
  const value = searchParams[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** Accept only filter choices actually offered in this directory. */
export function getDirectoryFilters(
  params: DirectorySearchParams,
  options: PublicOpportunityFilterOptions,
  scope: DirectoryScope,
) {
  function choice<T extends string>(
    key: string,
    options: readonly T[],
  ): T | "" {
    return options.find((value) => value === getParam(params, key)) ?? "";
  }
  const q = getParam(params, "q").slice(0, 120);
  const studentSort = choice("sort", studentOpportunitySortOptions);
  const publicSort = choice("sort", publicOpportunitySortOptions);
  function facet(
    key: "paidStatus" | "remoteType" | "location" | "specialty",
    values: string[],
  ) {
    const value = getParam(params, key);
    if (
      options.searchable?.includes(key) &&
      value.length <= 256 &&
      !value.includes("\0")
    )
      return value;
    // An old saved search may name a real requirement with zero current
    // listings. Keep it explicit instead of silently widening the result set.
    if (
      key === "paidStatus" &&
      [
        "Paid",
        "Unpaid",
        "Stipend",
        "Free",
        "Fee required",
        "Award",
        "Scholarship",
        "Volunteer",
      ].includes(value)
    )
      return value;
    if (
      key === "remoteType" &&
      ["Remote", "In person", "Hybrid"].includes(value)
    )
      return value;
    return choice(key, values);
  }
  return {
    q,
    type: choice("type", studentOpportunityTypeOptions),
    grade: choice("grade", gradeLevelCodes),
    specialty: facet("specialty", options.specialties),
    location: facet("location", options.locations),
    remoteType: facet("remoteType", options.remoteTypes),
    paidStatus: facet("paidStatus", options.paidStatuses),
    applicationMethod: choice("applicationMethod", applicationMethods),
    availabilityStatus: choice("availabilityStatus", availabilityStatuses),
    deadline: choice("deadline", publicOpportunityDeadlineOptions),
    eligibility: choice("eligibility", eligibilityCategories),
    sort:
      scope === "student"
        ? q
          ? studentSort || "relevance"
          : studentSort && studentSort !== "relevance"
            ? studentSort
            : "recent"
        : publicSort && (q || publicSort !== "relevance")
          ? publicSort
          : "newest",
  };
}

export function getDirectoryQuery(
  filters: DirectoryFilters,
): PublicOpportunityQuery {
  return {
    applicationMethod: filters.applicationMethod || undefined,
    availabilityStatus: filters.availabilityStatus || undefined,
    deadline: filters.deadline || undefined,
    grade: filters.grade || undefined,
    location: filters.location || undefined,
    paidStatus: filters.paidStatus || undefined,
    q: filters.q || undefined,
    remoteType: filters.remoteType || undefined,
    sort:
      filters.sort === "recent" || filters.sort === "best-fit"
        ? undefined
        : filters.sort,
    specialty: filters.specialty || undefined,
    type: filters.type || undefined,
  };
}

export function directoryParams(
  filters: DirectoryFilters,
  page = 1,
  scope: DirectoryScope = "student",
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (
      !value.trim() ||
      (key === "sort" &&
        ((value === "recent" && !filters.q) ||
          value === "newest" ||
          (value === "relevance" && scope === "student")))
    )
      continue;
    params.set(key, value.trim());
  }
  if (page > 1) params.set("page", String(page));
  return params;
}

export function directoryHref(pathname: string, params: URLSearchParams) {
  return params.size ? `${pathname}?${params}` : pathname;
}

// An empty set of directory filters still identifies page one. An absent set
// means a standalone detail link with no result to restore.
export function publicListingHref(path: string, params?: URLSearchParams) {
  if (!params) return path;
  return directoryHref(
    path,
    params.size ? params : new URLSearchParams({ page: "1" }),
  );
}

// Detail links carry only the directory's own filters. Never navigate to an
// arbitrary return URL supplied in the query string.
export function directoryReturnParams(
  params: DirectorySearchParams,
  scope: DirectoryScope = "public",
) {
  const query = new URLSearchParams();
  for (const key of [
    "q",
    "type",
    "grade",
    "specialty",
    "location",
    "remoteType",
    "paidStatus",
    "applicationMethod",
    "availabilityStatus",
    "deadline",
    "eligibility",
    "sort",
    "page",
  ]) {
    const value = getParam(params, key);
    if (value) query.set(key, value.slice(0, 256));
  }
  if (
    scope === "student" &&
    (params.from === "discover" || params.from === "saved")
  ) {
    query.set("from", params.from);
    const card = getParam(params, "card");
    if (params.from === "discover" && card)
      query.set("card", card.slice(0, 128));
  }
  return query;
}

export function directoryBackLink(
  scope: DirectoryScope,
  params: DirectorySearchParams,
  id: string,
) {
  const anchor = `#listing-${encodeURIComponent(id)}`;
  if (scope === "student" && params.from === "saved") {
    const page = getPageParam(params.page);
    return {
      href:
        "/dashboard/student/saved" + (page > 1 ? `?page=${page}` : "") + anchor,
      label: "Back to saved opportunities",
    };
  }
  const query = directoryReturnParams(params, scope);
  if (scope === "public") {
    // A shared or indexed detail URL has no known result page. Its listing
    // may be hundreds of pages away from the default set.
    if (!query.size) {
      return { href: "/opportunities", label: "Browse opportunities" };
    }
    if (query.get("page") === "1") query.delete("page");
  }
  if (query.get("from") === "discover") {
    query.delete("from");
    return {
      href: directoryHref("/dashboard/student/discover", query),
      label: "Back to Discover",
    };
  }
  return {
    href: directoryHref(directoryPath(scope), query) + anchor,
    label: "Back to opportunities",
  };
}
