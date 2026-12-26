import { OpportunityDirectory } from "@/components/opportunities/public-opportunity-filters";
import {
  DirectoryEmpty,
  DirectoryPagination,
} from "@/components/opportunities/directory-sections";
import {
  StudentDirectoryHeader,
  StudentOpportunityList,
} from "@/components/student/student-opportunity-list";
import { RecommendationEventTracker } from "@/components/student/recommendation-event-tracker";
import type { Prisma } from "@/generated/prisma/client";
import { createEmbeddingForText } from "@/lib/ai/embeddings";
import { prisma } from "@/lib/db/prisma";
import { getOpportunityMatchScore } from "@/lib/matching/match-score";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import {
  cosineSimilarity,
  parseEmbedding,
  similarityToBoost,
} from "@/lib/matching/vector-similarity";
import { getPageParam, getPagination, getTotalPages } from "@/lib/pagination";
import {
  buildPublicOpportunityWhere,
  getPublicOpportunityFilterOptions,
  publicOpportunityPageSize,
} from "@/lib/public/opportunities";
import { assertStudentAccess } from "@/lib/student/authorization";
import {
  directoryParams,
  getDirectoryFilters,
  getDirectoryQuery,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";
import { directorySelect } from "@/lib/student/opportunity-directory";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import {
  buildSemanticOpportunityWhere,
  getSemanticOpportunityScore,
} from "@/lib/student/semantic-opportunity-search";
import {
  studentDirectoryOpportunityWhere,
  savedDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";

const rank = { STRONG_MATCH: 0, POSSIBLE_MATCH: 1, NOT_ELIGIBLE: 2 } as const;

async function similarities(query: string, ids: string[]) {
  const byId = new Map<string, number>();
  if (!query || !ids.length) return byId;
  const vector = await createEmbeddingForText(query);
  if (!vector.available) return byId;
  const records = await prisma.embeddingRecord.findMany({
    where: { entityType: "OPPORTUNITY", entityId: { in: ids } },
    select: { embedding: true, entityId: true },
  });
  for (const record of records) {
    byId.set(
      record.entityId,
      cosineSimilarity(vector.embedding, parseEmbedding(record.embedding)),
    );
  }
  return byId;
}

export default async function StudentOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<DirectorySearchParams>;
}) {
  const { userId } = await assertStudentAccess();
  const [params, user, options] = await Promise.all([
    searchParams,
    getCurrentStudentProfile(userId),
    getPublicOpportunityFilterOptions(),
  ]);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const filters = getDirectoryFilters(params, options, "student");
  if (!profile) filters.eligibility = "";
  const now = new Date();
  const query = getDirectoryQuery(filters);
  const where: Prisma.OpportunityWhereInput = {
    ...buildPublicOpportunityWhere(
      { ...query, q: undefined, location: undefined },
      now,
    ),
    ...buildSemanticOpportunityWhere(filters.q),
    location: filters.location || undefined,
  };
  const orderBy: Prisma.OpportunityOrderByWithRelationInput[] = [
    ...(filters.sort === "deadline"
      ? [{ deadline: { sort: "asc" as const, nulls: "last" as const } }]
      : []),
    { publishedAt: "desc" },
    { createdAt: "desc" },
    { id: "asc" },
  ];
  const requestedPage = getPageParam(params.page);
  const matchingSort =
    filters.sort === "best-fit" || filters.sort === "relevance";
  // Only profile-derived ranking and eligibility need all matching candidates.
  // Date-sorted browsing uses a bounded database page and skips vector lookup.
  const rankAll = matchingSort || Boolean(filters.eligibility);
  const filterParams = directoryParams(filters);
  const filtered = Array.from(filterParams.keys()).some(
    (key) => key !== "sort",
  );
  const published = prisma.opportunity.count({
    where: studentDirectoryOpportunityWhere(now),
  });
  const count = rankAll
    ? null
    : filtered
      ? prisma.opportunity.count({ where })
      : published;
  const [publishedCount, dbCount, resume, saved] = await Promise.all([
    published,
    count,
    profile
      ? prisma.resume.findFirst({
          where: { studentProfileId: profile.id },
          orderBy: { updatedAt: "desc" },
          select: { extractedSkills: true },
        })
      : null,
    profile
      ? prisma.savedOpportunity.findMany({
          where: {
            studentProfileId: profile.id,
            dismissedAt: null,
            opportunity: savedDirectoryOpportunityWhere(),
          },
          select: { opportunityId: true },
        })
      : [],
  ]);
  const pageSize = publicOpportunityPageSize;
  const bounds = getPagination(
    Math.min(requestedPage, getTotalPages(dbCount ?? 0, pageSize)),
    pageSize,
  );
  const candidates = await prisma.opportunity.findMany({
    where,
    orderBy,
    select: directorySelect,
    ...(rankAll ? {} : { skip: bounds.skip, take: bounds.take }),
  });
  const scores = await similarities(
    matchingSort ? filters.q : "",
    candidates.map((item) => item.id),
  );
  const savedIds = new Set(saved.map((record) => record.opportunityId));
  const matches = candidates
    .map((opportunity) => {
      const vectorSimilarity = scores.get(opportunity.id) ?? 0;
      const relevance = matchingSort
        ? getSemanticOpportunityScore(opportunity, filters.q) +
          similarityToBoost(vectorSimilarity, 8)
        : 0;
      return {
        opportunity,
        vectorSimilarity,
        relevance,
        match: getOpportunityMatchScore({ opportunity, profile, resume }),
        eligibility: evaluateOpportunityEligibility({
          opportunity,
          student: profile,
          now,
        }),
        saved: profile ? savedIds.has(opportunity.id) : undefined,
      };
    })
    .filter(
      ({ eligibility }) =>
        !filters.eligibility || eligibility.category === filters.eligibility,
    );
  if (filters.sort === "best-fit") {
    matches.sort(
      (a, b) =>
        rank[a.eligibility.category] - rank[b.eligibility.category] ||
        b.match.score + b.relevance - (a.match.score + a.relevance),
    );
  } else if (filters.sort === "relevance") {
    matches.sort((a, b) => b.relevance - a.relevance);
  }

  const totalCount = dbCount ?? matches.length;
  const totalPages = getTotalPages(totalCount, pageSize);
  const page = Math.min(requestedPage, totalPages);
  const { skip, take } = getPagination(page, pageSize);
  const listings = rankAll ? matches.slice(skip, skip + take) : matches;

  return (
    <>
      <StudentDirectoryHeader
        publishedCount={publishedCount}
        savedCount={saved.length}
      />
      {filters.q ? (
        <RecommendationEventTracker
          events={[
            {
              eventType: "SEARCH_RESULTS",
              resultCount: totalCount,
              searchQuery: filters.q,
              source: "student_opportunity_board",
            },
          ]}
        />
      ) : null}
      <OpportunityDirectory
        visibleIds={listings.map(({ opportunity }) => opportunity.id)}
        filters={filters}
        options={options}
        resultCount={totalCount}
        scope="student"
        showEligibility={Boolean(profile)}
      >
        {listings.length ? (
          <StudentOpportunityList
            listings={listings}
            now={now}
            params={directoryParams(filters, page)}
          />
        ) : (
          <DirectoryEmpty scope="student" filtered={filtered} />
        )}
        <DirectoryPagination
          filters={filters}
          scope="student"
          page={page}
          totalPages={totalPages}
        />
      </OpportunityDirectory>
    </>
  );
}
