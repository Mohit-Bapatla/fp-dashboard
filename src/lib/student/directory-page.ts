import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  eligibilityRankSql,
  eligibilitySql,
} from "@/lib/matching/eligibility-sql";
import {
  countVisibleEligibility,
  visibleEligibilityCounts,
  latestPublicIds,
} from "@/lib/matching/eligibility-groups";
import { parseGradeLevelCode } from "@/lib/matching/grade-levels";
import { fitSql, preferredFitProbe } from "@/lib/matching/fit-sql";
import {
  getOpportunityMatchScore,
  type MatchResume,
  type MatchStudentProfile,
} from "@/lib/matching/match-score";
import {
  evaluateOpportunityEligibility,
  type EligibilityStudent,
} from "@/lib/matching/opportunity-eligibility";
import {
  similarityToBoost,
  storedSimilarities,
} from "@/lib/matching/vector-similarity";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { getPagination, getTotalPages } from "@/lib/pagination";
import {
  getPublicDirectoryCount,
  getCompleteSpecialties,
} from "@/lib/public/directory-facets";
import {
  directoryFromSql,
  directoryOrderSql,
  directoryRankSql,
  preparedDirectoryWhereSql,
} from "@/lib/public/directory-sql";
import { publicOpportunityPageSize } from "@/lib/public/opportunities";
import { directorySelect } from "./opportunity-directory";
import {
  directoryParams,
  getDirectoryQuery,
  type DirectoryFilters,
} from "./opportunity-filters";
import { savedWhere } from "./saved-page";

type DirectoryProfile = MatchStudentProfile &
  EligibilityStudent & { id: string };
type Candidate = { id: string; priority: number; score: number };
const windowSize = 4 * publicOpportunityPageSize;

// Keep rank partitions anchored at absolute page boundaries. Optional stored
// vector boosts can reorder their own partition but never move an ID between
// partitions, so adjacent pages don't accidentally repeat a card.
export function directoryCandidatesSql({
  where,
  filters,
  profile,
  resume,
  offset,
}: {
  where: Prisma.Sql;
  filters: DirectoryFilters;
  profile: DirectoryProfile | null;
  resume: MatchResume;
  offset: number;
}) {
  const best = filters.sort === "best-fit" && profile;
  const ranked = Boolean(best) || filters.sort === "relevance";
  const priority =
    best && !filters.eligibility ? eligibilityRankSql(best) : Prisma.sql`0`;
  const fit = best ? fitSql(best, resume) : Prisma.sql`0`;
  const lexical =
    ranked && filters.q
      ? Prisma.sql`20*(${directoryRankSql(filters.q)})`
      : Prisma.sql`0`;
  const order = directoryOrderSql(
    filters.sort === "deadline" ? "deadline" : "newest",
  );
  const limit = ranked && profile ? windowSize : publicOpportunityPageSize;
  return Prisma.sql`SELECT o.id,${priority} AS priority, (${fit}+${lexical})::float8 AS score
    ${directoryFromSql} WHERE ${where}
    ORDER BY ${ranked ? Prisma.sql`priority ASC, score DESC,` : Prisma.empty}${order}
    LIMIT ${limit} OFFSET ${offset}`;
}

export async function getStudentDirectoryPage({
  filters,
  profile,
  requestedPage,
  now = new Date(),
}: {
  filters: DirectoryFilters;
  profile: DirectoryProfile | null;
  requestedPage: number;
  now?: Date;
}) {
  const query = getDirectoryQuery(filters);
  const filtered = Array.from(directoryParams(filters).keys()).some(
    (key) => key !== "sort",
  );
  const condition = await preparedDirectoryWhereSql(
    { ...query, exactLocation: true },
    now,
  );
  const where =
    profile && filters.eligibility
      ? Prisma.sql`(${condition}) AND ${eligibilitySql(profile, filters.eligibility)}`
      : condition;
  const published = getPublicDirectoryCount();
  async function count() {
    if (!filtered) return published;
    if (
      profile &&
      filters.eligibility &&
      ![...directoryParams(filters).keys()].some(
        (key) => key !== "sort" && key !== "eligibility",
      )
    ) {
      const grouped = await countVisibleEligibility(
        profile,
        filters.eligibility,
      );
      if (grouped !== null) return grouped;
    }
    const [row] = await prisma.$queryRaw<
      { n: number }[]
    >`SELECT count(*)::int AS n ${directoryFromSql} WHERE ${where}`;
    return row.n;
  }
  const [publishedCount, totalCount, resume, savedCount] = await Promise.all([
    published,
    count(),
    profile
      ? prisma.resume.findFirst({
          where: { studentProfileId: profile.id },
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
          select: { id: true, extractedSkills: true },
        })
      : null,
    profile
      ? prisma.savedOpportunity.count({ where: savedWhere(profile.id) })
      : 0,
  ]);
  const totalPages = getTotalPages(totalCount, publicOpportunityPageSize);
  const { skip, take, page } = getPagination(
    Math.min(requestedPage, totalPages),
    publicOpportunityPageSize,
  );
  const rerank =
    profile && (filters.sort === "best-fit" || filters.sort === "relevance");
  const offset = rerank ? Math.floor(skip / windowSize) * windowSize : skip;
  const read = (condition: Prisma.Sql, selection = filters) =>
    prisma.$queryRaw<Candidate[]>(
      directoryCandidatesSql({
        where: condition,
        filters: selection,
        profile,
        resume,
        offset,
      }),
    );
  let candidates: Candidate[] | undefined;
  if (
    profile &&
    !filtered &&
    filters.sort === "best-fit" &&
    offset === 0 &&
    totalCount >= windowSize
  ) {
    const [counts, specialties] = await Promise.all([
      visibleEligibilityCounts(profile),
      getCompleteSpecialties(),
    ]);
    const category = counts
      ? counts.STRONG_MATCH
        ? "STRONG_MATCH"
        : counts.POSSIBLE_MATCH
          ? "POSSIBLE_MATCH"
          : "NOT_ELIGIBLE"
      : profile.ageYears == null || !parseGradeLevelCode(profile.gradeYear)
        ? "POSSIBLE_MATCH"
        : "STRONG_MATCH";
    // A full first-category window is the exact first rank partition. If it
    // runs out, use the complete rank query across all categories instead.
    if (!counts || counts[category] >= windowSize) {
      const eligible = Prisma.sql`(${where}) AND ${eligibilitySql(profile, category)}`;
      const selection = {
        ...filters,
        eligibility: category,
      } satisfies DirectoryFilters;
      const probe = preferredFitProbe(profile, resume, specialties);
      if (probe) {
        const preferred = await read(
          Prisma.sql`${eligible} AND ${probe.where}`,
          selection,
        );
        if (
          preferred.length === windowSize &&
          preferred[windowSize - 1].score > probe.outside
        )
          candidates = preferred;
      }
      if (!candidates) {
        const top = await read(eligible, selection);
        if (top.length === windowSize) candidates = top;
      }
    }
  }
  if (
    profile &&
    filters.eligibility &&
    filters.sort === "recent" &&
    offset === 0 &&
    totalCount
  ) {
    const prefix = await latestPublicIds();
    const first = await read(
      Prisma.sql`(${where}) AND o.id=ANY(${prefix}::text[])`,
    );
    if (first.length === Math.min(take, totalCount)) candidates = first;
  }
  candidates ??= totalCount ? await read(where) : [];
  const vectors = rerank
    ? await storedSimilarities(
        profile.id,
        resume?.id,
        candidates.map((row) => row.id),
      )
    : new Map<string, number>();
  if (vectors.size) {
    const score = (row: Candidate) =>
      row.score + similarityToBoost(vectors.get(row.id) ?? 0, 8);
    candidates.sort((a, b) => a.priority - b.priority || score(b) - score(a));
  }
  const ids = candidates
    .slice(skip - offset, skip - offset + take)
    .map((item) => item.id);
  const [rows, saved] = await Promise.all([
    ids.length
      ? prisma.opportunity.findMany({
          where: { ...studentDirectoryOpportunityWhere(now), id: { in: ids } },
          take,
          select: directorySelect,
        })
      : [],
    profile && ids.length
      ? prisma.savedOpportunity.findMany({
          where: {
            studentProfileId: profile.id,
            dismissedAt: null,
            opportunityId: { in: ids },
          },
          select: { opportunityId: true },
          take,
        })
      : [],
  ]);
  const savedIds = new Set(saved.map((row) => row.opportunityId));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const listings = ids.flatMap((id) => {
    const opportunity = byId.get(id);
    if (!opportunity) return [];
    const eligibility = evaluateOpportunityEligibility({
      opportunity,
      student: profile,
      now,
    });
    if (
      profile &&
      filters.eligibility &&
      eligibility.category !== filters.eligibility
    )
      return [];
    return [
      {
        opportunity: {
          ...opportunity,
          description: opportunity.shortDescription
            ? null
            : (opportunity.description?.slice(0, 480) ?? null),
        },
        eligibility,
        match: getOpportunityMatchScore({ opportunity, profile, resume }),
        vectorSimilarity: vectors.get(id) ?? 0,
        saved: profile ? savedIds.has(id) : undefined,
      },
    ];
  });
  return {
    listings,
    filtered,
    publishedCount,
    savedCount,
    totalCount,
    totalPages,
    page,
    now,
  };
}
