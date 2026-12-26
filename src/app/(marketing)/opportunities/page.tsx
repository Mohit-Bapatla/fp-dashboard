import { JsonLd } from "@/components/marketing/json-ld";
import { siteConfig } from "@/lib/site-config";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

import { DashboardEntryButton } from "@/components/marketing/dashboard-entry-button";
import {
  DirectoryEmpty,
  DirectoryIntro,
  DirectoryPagination,
} from "@/components/opportunities/directory-sections";
import { OpportunityDirectory } from "@/components/opportunities/public-opportunity-filters";
import { PublicOpportunityCard } from "@/components/opportunities/public-opportunity-card";
import styles from "@/components/opportunities/directory.module.css";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { getPageParam, getPagination, getTotalPages } from "@/lib/pagination";
import { getDirectoryViewer } from "@/lib/public/directory-viewer";
import {
  getPublicOpportunitiesForEligibility,
  getPublicOpportunityPage,
  getPublicOpportunityFilterOptions,
  publicOpportunityPageSize,
  type PublicOpportunity,
} from "@/lib/public/opportunities";
import { createPublicMetadata } from "@/lib/public-metadata";
import {
  directoryParams,
  getDirectoryFilters,
  getDirectoryQuery,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: PublicOpportunitiesPageProps) {
  const params = await searchParams;
  const page = getPageParam(params.page);
  const extra = Object.keys(params).some(
    (k) => k !== "page" && !/^(utm_|gclid$|fbclid$)/.test(k),
  );
  const ambiguous = params.page !== undefined && String(page) !== params.page;
  const beyondEnd =
    !extra &&
    !ambiguous &&
    page > 1 &&
    (page - 1) * publicOpportunityPageSize >=
      (await prisma.opportunity.count({
        where: studentDirectoryOpportunityWhere(),
      }));
  const indexedPage = !extra && !ambiguous && page > 1 && !beyondEnd;
  const suffix = indexedPage ? " – Page " + page : "";
  return {
    ...createPublicMetadata({
      description:
        "Browse verified healthcare internships, research, shadowing, volunteering, mentorship, programs, and events." +
        suffix,
      path: indexedPage ? `/opportunities?page=${page}` : "/opportunities",
      socialTitle:
        "Explore verified healthcare opportunities | Future Physicians",
      title: "Explore Healthcare Opportunities" + suffix,
    }),
    ...(extra || ambiguous || beyondEnd
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

type PublicOpportunitiesPageProps = {
  searchParams: Promise<DirectorySearchParams>;
};

export default function PublicOpportunitiesPage(
  props: PublicOpportunitiesPageProps,
) {
  return (
    <div className="fp-studio">
      <DirectoryIntro />
      <div className={styles.container}>
        {/* Keep the listing links and GET form usable in the first HTML
            document, including for readers without JavaScript. */}
        <PublicOpportunitiesContent {...props} />
      </div>
    </div>
  );
}

async function PublicOpportunitiesContent({
  searchParams,
}: PublicOpportunitiesPageProps) {
  const viewerPromise = getMarketingViewer();
  const [params, options, viewer, student] = await Promise.all([
    searchParams,
    getPublicOpportunityFilterOptions(),
    viewerPromise,
    viewerPromise.then(getDirectoryViewer),
  ]);
  const filters = getDirectoryFilters(params, options, "public");
  if (!student) filters.eligibility = "";
  const requestedPage = getPageParam(params.page);
  const query = getDirectoryQuery(filters);
  const now = new Date();
  const withEligibility = (opportunity: PublicOpportunity) => ({
    opportunity,
    eligibility: student
      ? evaluateOpportunityEligibility({
          now,
          opportunity,
          student: student.profile,
        })
      : null,
  });

  let listings: ReturnType<typeof withEligibility>[];
  let page: number;
  let totalCount: number;
  let totalPages: number;

  if (filters.eligibility) {
    const matched = (await getPublicOpportunitiesForEligibility(query))
      .map(withEligibility)
      .filter(
        ({ eligibility }) => eligibility?.category === filters.eligibility,
      );
    totalCount = matched.length;
    totalPages = getTotalPages(totalCount, publicOpportunityPageSize);
    page = Math.min(requestedPage, totalPages);
    const { skip, take } = getPagination(page, publicOpportunityPageSize);
    listings = matched.slice(skip, skip + take);
  } else {
    const result = await getPublicOpportunityPage({
      ...query,
      page: requestedPage,
    });
    listings = result.opportunities.map(withEligibility);
    page = result.page;
    totalCount = result.totalCount;
    totalPages = result.totalPages;
  }

  const canonical = directoryParams(filters, page);
  const filtered = Array.from(canonical.keys()).some(
    (key) => key !== "sort" && key !== "page",
  );
  return (
    <OpportunityDirectory
      visibleIds={listings.map(({ opportunity }) => opportunity.id)}
      filters={filters}
      options={options}
      resultCount={totalCount}
      showEligibility={Boolean(student)}
      scope="public"
    >
      {!student && !filtered && listings.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: listings.map(({ opportunity }, i) => ({
              "@type": "ListItem",
              position: (page - 1) * publicOpportunityPageSize + i + 1,
              name: opportunity.title,
              url:
                siteConfig.url +
                "/opportunities/" +
                encodeURIComponent(opportunity.id),
            })),
          }}
        />
      )}
      {listings.length ? (
        <div className={styles.cards}>
          {listings.map(({ opportunity, eligibility }) => (
            <PublicOpportunityCard
              compare
              key={opportunity.id}
              now={now}
              opportunity={opportunity}
              eligibility={eligibility}
              viewerRole={viewer.role}
              saved={
                student?.canSave ? student.saved.has(opportunity.id) : undefined
              }
              params={canonical}
            />
          ))}
        </div>
      ) : (
        <DirectoryEmpty filtered={filtered} scope="public">
          {!filtered && (
            <DashboardEntryButton
              returnTo="/dashboard/student/opportunities"
              variant="primary"
            />
          )}
        </DirectoryEmpty>
      )}
      <DirectoryPagination
        scope="public"
        filters={filters}
        page={page}
        totalPages={totalPages}
      />
      <p className="mt-6 max-w-3xl text-pretty text-sm leading-relaxed text-muted-foreground">
        {student
          ? "We compare your profile with each host’s published requirements. "
          : ""}
        Hosts make the final decision about eligibility and placement. Check
        their latest requirements before applying.
      </p>
    </OpportunityDirectory>
  );
}
