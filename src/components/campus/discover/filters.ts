import type {
  PublicOpportunityFilterOptions,
  DirectoryFacet,
} from "@/lib/public/directory-facets";
import type { DiscoverListing } from "../listing";
import {
  formatGradeLevelCode,
  gradeLevelCodes,
} from "@/lib/matching/grade-levels";
import { studentOpportunityTypeOptions } from "@/lib/student/opportunity-filters";

export const emptyFilters = {
  q: "",
  type: "",
  grade: "",
  deadline: "",
  location: "",
  remoteType: "",
  paidStatus: "",
  availabilityStatus: "",
  applicationMethod: "",
  specialty: "",
  eligibility: "",
  sort: "newest",
};

export type Filters = typeof emptyFilters;
export type Field = Exclude<keyof Filters, "q">;
export const fieldLabels = {
  type: "Opportunity type",
  grade: "Education level",
  deadline: "Deadline",
  location: "Location",
  remoteType: "Format",
  paidStatus: "Compensation",
  availabilityStatus: "Availability",
  applicationMethod: "Application method",
  specialty: "Specialty",
  eligibility: "Profile match",
  sort: "Sort by",
} satisfies Record<Field, string>;

export const fields = Object.keys(fieldLabels) as Field[];
export const matchLabels = {
  STRONG_MATCH: "Strong match",
  POSSIBLE_MATCH: "Possible match",
  NOT_ELIGIBLE: "May not qualify",
};
export const methodLabels = {
  EXTERNAL_PORTAL: "Apply with the host",
  FP_INTERNAL: "Apply through FP",
  FP_REFERRAL: "FP introduction",
};

export function typeName(type: string) {
  return type[0] + type.slice(1).toLowerCase();
}

type Choice = [value: string, label: string];
export type Options = Record<Field, Choice[]> & {
  searchable?: DirectoryFacet[];
};

export function discoverChoices(
  facets: PublicOpportunityFilterOptions,
): Options {
  function choices(values: string[]): Choice[] {
    return values.map((value) => [value, value]);
  }
  return {
    ...filterChoices([]),
    location: choices(facets.locations),
    paidStatus: choices(facets.paidStatuses),
    remoteType: choices(facets.remoteTypes),
    specialty: choices(facets.specialties),
    searchable: facets.searchable,
  };
}

export function filterChoices(rows: DiscoverListing[]): Options {
  function choices(
    field: "location" | "remoteType" | "paidStatus" | "specialty",
  ): Choice[] {
    const values = new Set(rows.map((row) => row[field]).filter(Boolean));
    return Array.from(values)
      .sort((a, b) => a.localeCompare(b, "en"))
      .map((value) => [value, value]);
  }

  return {
    type: studentOpportunityTypeOptions.map((value) => [
      value,
      typeName(value),
    ]),
    grade: gradeLevelCodes.map((grade) => [grade, formatGradeLevelCode(grade)]),
    deadline: [
      ["30-days", "Next 30 days"],
      ["60-days", "Next 60 days"],
      ["90-days", "Next 90 days"],
      ["rolling", "Rolling applications"],
    ],
    location: choices("location"),
    remoteType: choices("remoteType"),
    paidStatus: choices("paidStatus"),
    specialty: choices("specialty"),
    availabilityStatus: [
      ["OPEN", "Open"],
      ["OPENING_SOON", "Not yet open"],
      ["ROLLING", "Rolling"],
    ],
    applicationMethod: Object.entries(methodLabels),
    eligibility: Object.entries(matchLabels),
    sort: [
      ["newest", "Newest"],
      ["deadline", "Earliest deadline"],
      ["recently-verified", "Recently verified"],
    ],
  };
}

export function readFilters(
  params: URLSearchParams,
  options: Options,
): Filters {
  const filters = {
    ...emptyFilters,
    q: params.get("q")?.replaceAll("\0", "").trim().slice(0, 120) || "",
  };
  for (const key of fields) {
    const value = params.get(key)?.trim();
    if (
      value &&
      value.length <= 256 &&
      !value.includes("\0") &&
      (options.searchable?.some((field) => field === key) ||
        options[key].some(([choice]) => choice === value))
    ) {
      filters[key] = value;
    }
  }
  return filters;
}

export function filterQuery(filters: Filters) {
  const params = new URLSearchParams();
  for (const key of ["q", ...fields] as const) {
    if (filters[key] && filters[key] !== emptyFilters[key]) {
      params.set(key, filters[key]);
    }
  }
  return params;
}

const exactFields = [
  "type",
  "location",
  "remoteType",
  "paidStatus",
  "availabilityStatus",
  "applicationMethod",
  "specialty",
  "eligibility",
] as const;

export function filterListings(
  rows: DiscoverListing[],
  filters: Filters,
  asOf: number,
) {
  const term = filters.q.trim().toLowerCase();
  const until = asOf + Number.parseInt(filters.deadline, 10) * 86_400_000;
  const matches = rows.filter((row) => {
    if (exactFields.some((key) => filters[key] && row[key] !== filters[key])) {
      return false;
    }
    if (filters.grade && !row.grades.some((value) => value === filters.grade)) {
      return false;
    }
    if (filters.deadline === "rolling" && !row.rolling) return false;
    if (
      Number.isFinite(until) &&
      (row.deadline === null || row.deadline < asOf || row.deadline > until)
    ) {
      return false;
    }
    return (
      !term ||
      [
        row.title,
        row.organization,
        row.type,
        row.summary,
        row.description,
        row.location,
        row.remoteType,
        row.specialty,
        row.requirements,
      ].some((value) => value?.toLowerCase().includes(term))
    );
  });
  if (filters.sort === "deadline") {
    matches.sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity));
  } else if (filters.sort === "recently-verified") {
    matches.sort((a, b) => (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0));
  }
  return matches;
}
