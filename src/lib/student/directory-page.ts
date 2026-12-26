import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  eligibilityRankSql,
  eligibilitySql,
} from "@/lib/matching/eligibility-sql";
import { fitSql } from "@/lib/matching/fit-sql";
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
import { getPublicDirectoryCount } from "@/lib/public/directory-facets";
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
  const [publishedCount, totalCount, resume, savedCount] = await Promise.all([
    published,
    filtered
      ? prisma.$queryRaw<
          Array<{ n: number }>
        >`SELECT count(*)::int AS n ${directoryFromSql} WHERE ${where}`.then(
          (rows) => rows[0].n,
        )
      : published,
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
  const candidates = totalCount
    ? await prisma.$queryRaw<Candidate[]>(
        directoryCandidatesSql({ where, filters, profile, resume, offset }),
      )
    : [];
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
