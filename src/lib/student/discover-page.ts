import "server-only";
import { createHash } from "node:crypto";
import { Prisma, type Opportunity } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  discoverSelect,
  toListing,
  type DeckBatch,
  type DeckPage,
  type DiscoverCard,
} from "@/components/campus/listing";
import {
  discoverChoices,
  filterQuery,
  readFilters,
} from "@/components/campus/discover/filters";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";
import { countVisibleEligibility } from "@/lib/matching/eligibility-groups";
import { eligibilitySql } from "@/lib/matching/eligibility-sql";
import {
  evaluateOpportunityEligibility,
  type EligibilityStudent,
} from "@/lib/matching/opportunity-eligibility";
import {
  isOpportunitySubmittable,
  studentDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";
import {
  getPublicOpportunityFilterOptions,
  getPublicDirectoryCount,
} from "@/lib/public/directory-facets";
import {
  directoryFromSql,
  directoryOrderSql,
  preparedDirectoryWhereSql,
} from "@/lib/public/directory-sql";
import {
  getDirectoryFilters,
  getDirectoryQuery,
} from "@/lib/student/opportunity-filters";
import {
  type DeckAnchor,
  type DeckSort,
  deckBoundarySql,
  makeDeckCursor,
  readDeckCursor,
  validCardId,
} from "./discover-cursor";

const batchSize = 16;
export type DiscoverProfile = NonNullable<EligibilityStudent> & { id: string };
type CardRecord = DeckAnchor &
  Pick<
    Opportunity,
    | "type"
    | "title"
    | "status"
    | "availabilityStatus"
    | "verificationStatus"
    | "opensAt"
    | "endsAt"
    | "isRolling"
    | "specialty"
    | "minimumGpa"
    | "residencyRequirement"
    | "citizenshipRequirement"
    | "requiredExperience"
    | "parentPermissionRequired"
    | "workAuthorizationRequired"
    | "eligibilityUnknowns"
    | "requiredCertifications"
    | "geographicScope"
    | "scheduleRequirements"
    | "minimumAge"
    | "maximumAge"
    | "acceptedGradeLevels"
    | "location"
    | "remoteType"
    | "paidStatus"
    | "city"
    | "state"
    | "country"
  > & { organization: string; summary: string | null; saved: boolean };

// The digest detects stale tabs after a user change. Authentication and
// authorization are always independent of this same-account check.
export function discoverViewer(userId: string, profileId: string) {
  return createHash("sha256")
    .update(JSON.stringify(["discover", userId, profileId]))
    .digest("hex");
}

function card(
  row: CardRecord,
  profile: DiscoverProfile,
  now: Date,
): DiscoverCard {
  const { category, insufficientInformation } = evaluateOpportunityEligibility({
    student: profile,
    opportunity: row,
    now,
  });
  return {
    eligibility: category,
    insufficientInformation,
    id: row.id,
    title: row.title,
    type: row.type,
    organization: row.organization,
    summary: row.summary,
    description: null,
    verified: row.verificationStatus === "VERIFIED",
    grades: row.acceptedGradeLevels,
    minimumAge: row.minimumAge,
    maximumAge: row.maximumAge,
    location:
      row.location?.trim() ||
      [row.city, row.state, row.country]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(", "),
    remoteType: row.remoteType?.trim() || "",
    paidStatus: row.paidStatus?.trim() || "",
    deadline: row.deadline?.getTime() ?? null,
    rolling: row.isRolling || row.availabilityStatus === "ROLLING",
    opening: getOpportunityOpening(row, now),
    accepting: isOpportunitySubmittable(row, now),
  };
}

const keyColumns = Prisma.sql`o.id, o."publishedAt", o."createdAt", o.deadline, o."lastVerifiedAt"`;
export async function prepareDiscover(
  profile: DiscoverProfile,
  params: URLSearchParams,
  now = new Date(),
) {
  const facets = await getPublicOpportunityFilterOptions();
  const options = discoverChoices(facets);
  const filters = readFilters(params, options);
  const query = filterQuery(filters);
  const filterKey = query.toString();
  const sort: DeckSort =
    filters.sort === "deadline" || filters.sort === "recently-verified"
      ? filters.sort
      : "newest";
  const fixed = getDirectoryFilters(
    Object.fromEntries(query),
    facets,
    "public",
  );
  const condition = await preparedDirectoryWhereSql(
    { ...getDirectoryQuery(fixed), exactLocation: true },
    now,
  );
  const where = fixed.eligibility
    ? Prisma.sql`(${condition}) AND ${eligibilitySql(profile, fixed.eligibility)}`
    : condition;
  const filtered = Array.from(query.keys()).some((key) => key !== "sort");

  async function count() {
    if (!filtered) return getPublicDirectoryCount();
    if (
      fixed.eligibility &&
      ![...query.keys()].some((key) => key !== "sort" && key !== "eligibility")
    ) {
      const grouped = await countVisibleEligibility(profile, fixed.eligibility);
      if (grouped !== null) return grouped;
    }
    const [row] = await prisma.$queryRaw<
      { n: number }[]
    >`SELECT count(*)::int AS n ${directoryFromSql} WHERE ${where}`;
    return row.n;
  }
  async function batch(boundary: Prisma.Sql): Promise<DeckBatch> {
    // Project the card face in SQL, including only a short summary. No full
    // descriptions, application instructions, private reasons or outbound URLs.
    const hits = await prisma.$queryRaw<CardRecord[]>`
     SELECT ${keyColumns},o.type,o.title,org.name AS organization,
       left(coalesce(nullif(o."shortDescription",''),o.description),360) AS summary,
       o.status,o."availabilityStatus",o."verificationStatus",o."opensAt",o."endsAt",o."isRolling",
       o.specialty,o."minimumGpa",o."residencyRequirement",o."citizenshipRequirement",
       o."requiredExperience",o."parentPermissionRequired",o."workAuthorizationRequired",
       o."eligibilityUnknowns",o."requiredCertifications",o."geographicScope",o."scheduleRequirements",
       o."minimumAge",o."maximumAge",o."acceptedGradeLevels"::text[] AS "acceptedGradeLevels",
       o.location,o.city,o.state,o.country,o."remoteType",o."paidStatus",
       EXISTS(SELECT 1 FROM "SavedOpportunity" s
         WHERE s."studentProfileId"=${profile.id} AND s."opportunityId"=o.id
           AND s."dismissedAt" IS NULL) AS saved
     ${directoryFromSql} WHERE (${where}) AND ${boundary}
     ORDER BY ${directoryOrderSql(sort)} LIMIT ${batchSize + 1}`;
    const visible = hits.slice(0, batchSize);
    const sentinel = hits[batchSize];
    return {
      rows: visible.map((row) => card(row, profile, now)),
      saved: visible.filter((row) => row.saved).map((row) => row.id),
      next: sentinel
        ? {
            id: sentinel.id,
            cursor: makeDeckCursor(sort, visible[batchSize - 1]),
          }
        : null,
    };
  }
  async function next(cursor: string | null) {
    const anchor = readDeckCursor(sort, cursor);
    return anchor ? batch(deckBoundarySql(sort, anchor, false)) : null;
  }
  async function page(): Promise<DeckPage> {
    const requestedId = params.get("card");
    if (!requestedId && params.get("reviewed") === "all") {
      const total = await count();
      return {
        filterKey,
        total,
        offset: total,
        requestedId: null,
        rows: [],
        saved: [],
        next: null,
      };
    }
    const [anchor] = validCardId(requestedId)
      ? await prisma.$queryRaw<DeckAnchor[]>`
     SELECT ${keyColumns} ${directoryFromSql}
     WHERE o.id=${requestedId} AND (${where}) LIMIT 1`
      : [];
    const boundary = anchor
      ? deckBoundarySql(sort, anchor, true)
      : Prisma.sql`TRUE`;
    // Only a bookmark needs a count before its current card. Incremental
    // prefetch uses the keyset alone and never repeats either count.
    const [cards, total, before] = await Promise.all([
      batch(boundary),
      count(),
      anchor
        ? prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n
       ${directoryFromSql} WHERE (${where}) AND (${boundary}) IS NOT TRUE`
        : null,
    ]);
    return {
      ...cards,
      filterKey,
      total,
      offset: before?.[0].n ?? 0,
      requestedId,
    };
  }
  return { options, page, count, next };
}

export async function discoverDetail(
  profile: DiscoverProfile,
  id: string,
  now = new Date(),
) {
  const record = await prisma.opportunity.findFirst({
    where: { ...studentDirectoryOpportunityWhere(now), id },
    select: discoverSelect,
  });
  return record ? toListing(record, profile, now) : null;
}
