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
import { getPageParam } from "@/lib/pagination";
import { getPublicOpportunityFilterOptions } from "@/lib/public/directory-facets";
import { assertStudentAccess } from "@/lib/student/authorization";
import {
  directoryParams,
  getDirectoryFilters,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";
import { getStudentDirectoryPage } from "@/lib/student/directory-page";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";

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
  const {
    listings,
    filtered,
    publishedCount,
    savedCount,
    totalCount,
    totalPages,
    page,
    now,
  } = await getStudentDirectoryPage({
    filters,
    profile,
    requestedPage: getPageParam(params.page),
  });

  return (
    <>
      <StudentDirectoryHeader
        publishedCount={publishedCount}
        savedCount={savedCount}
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
