import "server-only";
import { guideWhere, type Guide } from "./guides";

import { Prisma } from "@/generated/prisma/client";
import {
  countVisibleEligibility,
  latestPublicIds,
} from "@/lib/matching/eligibility-groups";
import { eligibilitySql } from "@/lib/matching/eligibility-sql";
import type {
  EligibilityCategory,
  EligibilityStudent,
} from "@/lib/matching/opportunity-eligibility";
import {
  directoryFromSql,
  directoryOrderSql,
  directoryRankSql,
  preparedDirectoryWhereSql,
  visibleSql,
} from "./directory-sql";
import { getPublicDirectoryCount } from "./directory-facets";
export {
  getPublicDirectoryCount,
  getPublicOpportunityFilterOptions,
  type PublicOpportunityFilterOptions,
} from "./directory-facets";
import type {
  ApplicationMethod,
  GradeLevelCode,
  OpportunityAvailabilityStatus,
  OpportunityType,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { isSafeExternalUrl } from "@/lib/security/safe-url";

import type {
  publicOpportunityDeadlineOptions,
  publicOpportunitySortOptions,
} from "@/lib/student/opportunity-filters";

export {
  publicOpportunityDeadlineOptions,
  publicOpportunitySortOptions,
} from "@/lib/student/opportunity-filters";

export type PublicOpportunitySort =
  (typeof publicOpportunitySortOptions)[number];
export type PublicOpportunityDeadline =
  (typeof publicOpportunityDeadlineOptions)[number];

export type PublicOpportunityQuery = {
  applicationMethod?: ApplicationMethod;
  availabilityStatus?: OpportunityAvailabilityStatus;
  deadline?: PublicOpportunityDeadline;
  grade?: GradeLevelCode;
  limit?: number;
  location?: string;
  paidStatus?: string;
  q?: string;
  remoteType?: string;
  sort?: PublicOpportunitySort;
  specialty?: string;
  type?: OpportunityType;
};

export const publicOpportunityPageSize = 12;

export type PublicOpportunityPage = {
  opportunities: PublicOpportunitySummary[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

const publicOpportunitySelect = {
  acceptedGradeLevels: true,
  applicationInstructions: true,
  applicationMethod: true,
  availabilityStatus: true,
  capacity: true,
  citizenshipRequirement: true,
  city: true,
  country: true,
  cycleLabel: true,
  deadline: true,
  description: true,
  eligibilityRequirements: true,
  eligibilityUnknowns: true,
  endsAt: true,
  essayQuestionCount: true,
  estimatedApplicationMinutes: true,
  estimatedWeeklyHours: true,
  geographicScope: true,
  id: true,
  isRolling: true,
  lastVerifiedAt: true,
  location: true,
  maximumAge: true,
  minimumAge: true,
  minimumGpa: true,
  officialApplicationUrl: true,
  officialSourceUrl: true,
  opensAt: true,
  organization: {
    select: {
      name: true,
      status: true,
      website: true,
    },
  },
  paidStatus: true,
  parentPermissionRequired: true,
  publishedAt: true,
  relationshipType: true,
  remoteType: true,
  requiredCertifications: true,
  requiredDocuments: true,
  requiredExperience: true,
  residencyRequirement: true,
  scheduleRequirements: true,
  shortDescription: true,
  specialty: true,
  startsAt: true,
  state: true,
  status: true,
  title: true,
  transportationNotes: true,
  type: true,
  verificationStatus: true,
  workAuthorizationRequired: true,
} satisfies Prisma.OpportunitySelect;

type PublicOpportunityRecord = Prisma.OpportunityGetPayload<{
  select: typeof publicOpportunitySelect;
}>;

function cleanText(value: string | undefined, maxLength = 120) {
  const cleaned = value?.trim().slice(0, maxLength);
  return cleaned || undefined;
}

function normalizeLimit(value: number | undefined, fallback = 100) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(Math.trunc(value ?? fallback), 1), 100);
}

function normalizePage(value: number | undefined) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(2_147_483_647, Math.max(Math.trunc(value ?? 1), 1));
}

function sanitizePublicOpportunity(
  opportunity: PublicOpportunityRecord,
): PublicOpportunityRecord {
  return {
    ...opportunity,
    officialApplicationUrl: isSafeExternalUrl(
      opportunity.officialApplicationUrl,
    )
      ? opportunity.officialApplicationUrl
      : null,
    officialSourceUrl: isSafeExternalUrl(opportunity.officialSourceUrl)
      ? opportunity.officialSourceUrl
      : null,
    organization: {
      ...opportunity.organization,
      website: isSafeExternalUrl(opportunity.organization.website)
        ? opportunity.organization.website
        : null,
    },
  };
}

function getDeadlineWhere(
  deadline: PublicOpportunityDeadline | undefined,
  now: Date,
): Prisma.OpportunityWhereInput | null {
  if (!deadline) return null;

  if (deadline === "rolling") {
    return {
      OR: [{ isRolling: true }, { availabilityStatus: "ROLLING" }],
    };
  }

  const dayCount =
    deadline === "30-days" ? 30 : deadline === "60-days" ? 60 : 90;
  const through = new Date(now);
  through.setUTCDate(through.getUTCDate() + dayCount);

  return { deadline: { gte: now, lte: through } };
}

function getApplicationMethodWhere(
  applicationMethod: ApplicationMethod | undefined,
): Prisma.OpportunityWhereInput | null {
  if (!applicationMethod) return null;

  // External public records always use an external application flow, even if
  // an older record still carries a different configured value.
  return applicationMethod === "EXTERNAL_PORTAL"
    ? {
        OR: [
          { relationshipType: "EXTERNAL_PUBLIC" },
          { applicationMethod: "EXTERNAL_PORTAL" },
        ],
      }
    : {
        applicationMethod,
        relationshipType: { not: "EXTERNAL_PUBLIC" },
      };
}

export function buildPublicOpportunityWhere(
  input: PublicOpportunityQuery,
  now: Date,
): Prisma.OpportunityWhereInput {
  const and: Prisma.OpportunityWhereInput[] = [
    studentDirectoryOpportunityWhere(now),
  ];
  const q = cleanText(input.q);
  const location = cleanText(input.location);
  const remoteType = cleanText(input.remoteType);
  const paidStatus = cleanText(input.paidStatus);
  const specialty = cleanText(input.specialty);

  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { shortDescription: { contains: q, mode: "insensitive" } },
        { specialty: { contains: q, mode: "insensitive" } },
        {
          organization: {
            is: { name: { contains: q, mode: "insensitive" } },
          },
        },
      ],
    });
  }

  if (input.type) and.push({ type: input.type });
  if (specialty) and.push({ specialty });
  if (remoteType) and.push({ remoteType });
  if (paidStatus) and.push({ paidStatus });
  if (location) {
    and.push({
      OR: [
        { location: { contains: location, mode: "insensitive" } },
        { city: { contains: location, mode: "insensitive" } },
        { state: { contains: location, mode: "insensitive" } },
        { country: { contains: location, mode: "insensitive" } },
      ],
    });
  }
  if (input.grade) {
    and.push({ acceptedGradeLevels: { has: input.grade } });
  }
  if (input.availabilityStatus) {
    and.push({ availabilityStatus: input.availabilityStatus });
  }

  const deadlineWhere = getDeadlineWhere(input.deadline, now);
  if (deadlineWhere) and.push(deadlineWhere);

  const applicationMethodWhere = getApplicationMethodWhere(
    input.applicationMethod,
  );
  if (applicationMethodWhere) and.push(applicationMethodWhere);

  return { AND: and };
}

function getPublicOpportunityOrderBy(
  sort: PublicOpportunitySort | undefined,
): Prisma.OpportunityOrderByWithRelationInput[] {
  if (sort === "deadline") {
    return [
      { deadline: { sort: "asc", nulls: "last" } },
      { publishedAt: "desc" },
      { id: "asc" },
    ];
  }

  if (sort === "recently-verified") {
    return [
      { lastVerifiedAt: { sort: "desc", nulls: "last" } },
      { publishedAt: "desc" },
      { id: "asc" },
    ];
  }

  return [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }];
}

export type PublicOpportunitySummary = Pick<
  PublicOpportunityRecord,
  | "id"
  | "title"
  | "type"
  | "specialty"
  | "description"
  | "shortDescription"
  | "applicationMethod"
  | "relationshipType"
  | "availabilityStatus"
  | "deadline"
  | "isRolling"
  | "opensAt"
  | "location"
  | "city"
  | "state"
  | "country"
  | "remoteType"
  | "paidStatus"
  | "minimumAge"
  | "maximumAge"
  | "acceptedGradeLevels"
  | "geographicScope"
  | "requiredCertifications"
  | "scheduleRequirements"
  | "minimumGpa"
  | "residencyRequirement"
  | "citizenshipRequirement"
  | "requiredExperience"
  | "parentPermissionRequired"
  | "workAuthorizationRequired"
  | "eligibilityUnknowns"
  | "officialApplicationUrl"
> & { organization: { name: string }; hasEligibilityRequirements: boolean };

// Return just the card and eligibility inputs. The detail reader below
// remains responsible for application materials, schedules and full text.
const summaryColumns = Prisma.sql`
  o.id, o.title, o.type, o.specialty, o."applicationMethod", o."relationshipType",
  o."availabilityStatus", o.deadline, o."isRolling", o."opensAt",
  o.location, o.city, o.state, o.country, o."remoteType", o."paidStatus",
  o."minimumAge", o."maximumAge", o."acceptedGradeLevels"::text[] AS "acceptedGradeLevels",
  o."geographicScope", o."requiredCertifications", o."scheduleRequirements",
  o."minimumGpa", o."residencyRequirement", o."citizenshipRequirement",
  o."requiredExperience", o."parentPermissionRequired", o."workAuthorizationRequired",
  o."eligibilityUnknowns", o."officialApplicationUrl",
  nullif(btrim(o."eligibilityRequirements"), '') IS NOT NULL AS "hasEligibilityRequirements",
  left(o."shortDescription", 420) AS "shortDescription",
  CASE WHEN nullif(o."shortDescription",'') IS NULL THEN left(o.description, 420) END AS description,
  json_build_object('name', org.name) AS organization`;

function sanitizedSummary(item: PublicOpportunitySummary) {
  return {
    ...item,
    officialApplicationUrl: isSafeExternalUrl(item.officialApplicationUrl)
      ? item.officialApplicationUrl
      : null,
  };
}

export async function getPublicOpportunities(
  input: PublicOpportunityQuery = {},
) {
  const where = await preparedDirectoryWhereSql(input, new Date());
  const rank =
    input.sort === "relevance" && input.q
      ? Prisma.sql`${directoryRankSql(input.q)} DESC,`
      : Prisma.empty;
  const rows = await prisma.$queryRaw<PublicOpportunitySummary[]>`
    SELECT ${summaryColumns} ${directoryFromSql}
    WHERE ${where}
    ORDER BY ${rank} ${directoryOrderSql(input.sort)}
    LIMIT ${normalizeLimit(input.limit)}`;
  return rows.map(sanitizedSummary);
}

type EligibilityFilter = {
  student: EligibilityStudent;
  category: EligibilityCategory;
};
type RequestedPage = PublicOpportunityQuery & {
  page?: number;
  pageSize?: number;
};

export async function getPublicOpportunityPage(
  {
    page: requestedPage,
    pageSize: requestedSize,
    ...input
  }: RequestedPage = {},
  eligibility?: EligibilityFilter,
): Promise<PublicOpportunityPage> {
  const pageSize = normalizeLimit(requestedSize, publicOpportunityPageSize);
  const requested = normalizePage(requestedPage);
  const order = directoryOrderSql(input.sort);
  const filtered = Object.entries(input).some(
    ([key, value]) => key !== "sort" && key !== "limit" && Boolean(value),
  );
  const personalCount =
    eligibility && !filtered
      ? await countVisibleEligibility(eligibility.student, eligibility.category)
      : null;

  if (!filtered && (!eligibility || personalCount !== null)) {
    // Reuse the exact count from the deadline-aware public facet snapshot.
    // For a numbered page near the end, start at the opposite index edge.
    const totalCount = personalCount ?? (await getPublicDirectoryCount());
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.min(requested, totalPages);
    const offset = (page - 1) * pageSize;
    const take = Math.min(pageSize, totalCount - offset);
    const fromEnd = totalCount - offset - take;
    const reverse = fromEnd < offset;
    async function read(prefix?: string[]) {
      if (take <= 0) return [];
      return prisma.$queryRaw<PublicOpportunitySummary[]>`
      WITH picked AS MATERIALIZED (
        SELECT o.id ${directoryFromSql} WHERE ${visibleSql(new Date())}
        ${eligibility ? Prisma.sql`AND (${eligibilitySql(eligibility.student, eligibility.category)})` : Prisma.empty}
        ${prefix ? Prisma.sql`AND o.id = ANY(${prefix}::text[])` : Prisma.empty}
        ORDER BY ${directoryOrderSql(input.sort, reverse)}
        LIMIT ${take} OFFSET ${reverse ? fromEnd : offset}
      )
      SELECT ${summaryColumns} ${directoryFromSql}
      JOIN picked ON picked.id = o.id
      ORDER BY ${order}`;
    }
    const probe =
      eligibility &&
      take > 0 &&
      page === 1 &&
      !reverse &&
      (!input.sort || input.sort === "newest");
    let rows = await read(probe ? await latestPublicIds() : undefined);
    if (probe && rows.length < take) rows = await read();
    return {
      opportunities: rows.map(sanitizedSummary),
      page,
      pageSize,
      totalCount,
      totalPages,
    };
  }

  // A private predicate is used only by this invocation. Materialize the
  // matching IDs and sort keys once, so exact counting and out-of-range page
  // clamping do not repeat text search or personalized eligibility evaluation.
  const where = await preparedDirectoryWhereSql(input, new Date());
  const category = eligibility
    ? Prisma.sql`AND (${eligibilitySql(eligibility.student, eligibility.category)})`
    : Prisma.empty;
  const rank =
    input.sort === "relevance" && input.q ? directoryRankSql(input.q) : null;
  const sortColumns =
    input.sort === "deadline"
      ? Prisma.sql`o.deadline`
      : input.sort === "recently-verified"
        ? Prisma.sql`o."lastVerifiedAt"`
        : Prisma.sql`o."createdAt"`;
  const rows = await prisma.$queryRaw<
    (PublicOpportunitySummary & { totalCount: number })[]
  >`
    WITH hits AS MATERIALIZED (
      SELECT o.id, o."publishedAt", ${sortColumns}
        ${rank ? Prisma.sql`, ${rank} AS score` : Prisma.empty}
      ${directoryFromSql} WHERE ${where} ${category}
    ), totals AS (SELECT count(*)::int AS n FROM hits),
    picked AS MATERIALIZED (
      SELECT o.id ${rank ? Prisma.sql`, o.score` : Prisma.empty}
      FROM hits o ORDER BY ${rank ? Prisma.sql`o.score DESC,` : Prisma.empty} ${order}
      LIMIT ${pageSize}
      OFFSET (SELECT least(${(requested - 1) * pageSize}::bigint,
        ((greatest(n,1) - 1) / ${pageSize}::int) * ${pageSize}::int) FROM totals)
    )
    SELECT ${summaryColumns}, totals.n AS "totalCount" ${directoryFromSql}
    JOIN picked ON picked.id = o.id CROSS JOIN totals
    ORDER BY ${rank ? Prisma.sql`picked.score DESC,` : Prisma.empty} ${order}`;
  const totalCount = rows[0]?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return {
    opportunities: rows.map(({ totalCount: count, ...item }) => {
      // The CTE repeats the same count across this bounded page only.
      void count;
      return sanitizedSummary(item);
    }),
    page: Math.min(requested, totalPages),
    pageSize,
    totalCount,
    totalPages,
  };
}

export async function getFeaturedPublicOpportunities(limit = 6) {
  return getPublicOpportunities({ limit: normalizeLimit(limit, 6) });
}

export async function getPublicOpportunity(opportunityId: string) {
  const id = opportunityId.trim().slice(0, 128);
  if (!id) return null;

  try {
    const opportunity = await prisma.opportunity.findFirst({
      select: publicOpportunitySelect,
      where: {
        AND: [studentDirectoryOpportunityWhere(), { id }],
      },
    });

    return opportunity ? sanitizePublicOpportunity(opportunity) : null;
  } catch (error) {
    // A deployment waiting on an additive opportunity migration should render
    // the same not-found state for every ID without probing private records.
    if (isOutOfSyncSchemaError(error)) return null;
    throw error;
  }
}

function isOutOfSyncSchemaError(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) return false;
  return error.code === "P2021" || error.code === "P2022";
}

export type PublicOpportunity = PublicOpportunityRecord;

export async function getPublicCollection(ids: string[]) {
  if (!ids.length) return [];
  const items = await prisma.opportunity.findMany({
    where: {
      AND: [
        studentDirectoryOpportunityWhere(),
        { id: { in: ids.slice(0, 12) } },
      ],
    },
    select: publicOpportunitySelect,
    take: 12,
  });
  return items
    .map(sanitizePublicOpportunity)
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export async function getGuidePage(guide: Guide, page: number) {
  const where = guideWhere(guide);
  const totalCount = await prisma.opportunity.count({ where });
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / publicOpportunityPageSize),
  );
  const rows =
    page > totalPages
      ? []
      : await prisma.opportunity.findMany({
          where,
          select: publicOpportunitySelect,
          orderBy: getPublicOpportunityOrderBy("deadline"),
          take: publicOpportunityPageSize,
          skip: (page - 1) * publicOpportunityPageSize,
        });
  return { totalCount, totalPages, items: rows.map(sanitizePublicOpportunity) };
}
