import { ArrowRight, Bookmark, CalendarClock } from "lucide-react";
import Link from "next/link";
import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import { EligibilityBadge } from "@/components/opportunities/eligibility-badge";
import { OpportunityRelationshipBadge } from "@/components/opportunities/opportunity-relationship-badge";
import {
  applicationDateLabel,
  formatOpportunityDate,
  formatOpportunityEnum,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import { RestoreListingPosition } from "@/components/opportunities/public-opportunity-filter-history-sync";
import {
  ListingFacts,
  OpportunityIllustration,
} from "@/components/opportunities/public-opportunity-card";
import { SaveOpportunity } from "@/components/opportunities/save-opportunity";
import { FollowOpportunity } from "@/components/student/student-opportunity-actions";
import { getStudentOpportunityOnboardingHref } from "@/components/student/student-opportunity-detail";
import { getPageParam } from "@/lib/pagination";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { assertStudentAccess } from "@/lib/student/authorization";
import { getStudentSavedPage } from "@/lib/student/saved-page";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import {
  isOpportunityPreparable,
  isOpportunitySubmittable,
} from "@/lib/opportunities/student-visibility";

export default async function StudentSavedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const {
    items: saved,
    page,
    totalPages,
    totalCount,
    alerts,
  } = await getStudentSavedPage(
    profile?.id ?? null,
    getPageParam((await searchParams).page),
  );
  const source = page === 1 ? "from=saved" : `from=saved&page=${page}`;
  const now = new Date();
  const browse = "/dashboard/student/opportunities";
  return (
    <div className="space-y-6">
      <RestoreListingPosition />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
            Saved opportunities
          </h1>
          {saved.length ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {totalCount} saved · {alerts} with alerts on
            </p>
          ) : null}
        </div>
        {saved.length ? (
          <Link className="workspace-secondary" href={browse}>
            Browse opportunities <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </header>
      {!saved.length ? (
        <section className="workspace-panel flex flex-col items-center gap-4 py-12 text-center">
          <Bookmark className="text-primary" size={32} aria-hidden="true" />
          <h2 className="workspace-title">
            {profile
              ? "No saved opportunities yet"
              : "Complete your profile to save"}
          </h2>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            {profile
              ? "Choose Save on a listing to compare programs here, follow opening dates and prepare your application."
              : "Your student profile connects the listings you save with your eligibility and application plans."}
          </p>
          <Link
            className="workspace-action"
            href={
              profile ? browse : getStudentOpportunityOnboardingHref(browse)
            }
          >
            {profile ? "Browse opportunities" : "Complete profile"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {saved.map(({ opportunity, followReopening }) => {
            const eligibility = evaluateOpportunityEligibility({
              opportunity,
              student: profile,
              now,
            });
            const note =
              eligibility.blockingReasons[0] ??
              eligibility.concerns[0] ??
              eligibility.unknowns[0] ??
              eligibility.confirmedMatches[0];
            const preparable = isOpportunityPreparable(opportunity, now);
            const submittable = isOpportunitySubmittable(opportunity, now);
            const awaitingOpening = preparable && !submittable;
            const verified = formatOpportunityDate(opportunity.lastVerifiedAt);
            const opening = awaitingOpening
              ? getOpportunityOpening(opportunity, now)
              : null;
            return (
              <article
                className="workspace-panel flex scroll-mt-24 flex-col gap-4 target:border-primary [overflow-wrap:anywhere]"
                key={opportunity.id}
                id={`listing-${opportunity.id}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-sm font-bold">
                    <OpportunityIllustration type={opportunity.type} />
                    {formatOpportunityEnum(opportunity.type)}
                  </div>
                  <SaveOpportunity
                    id={opportunity.id}
                    saved
                    title={opportunity.title}
                    removeLabel="Remove"
                  />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">
                    {opportunity.organization.name}
                  </p>
                  <h2 className="workspace-title mt-2">
                    <Link
                      className="underline-offset-4 hover:underline"
                      href={`${browse}/${opportunity.id}?${source}`}
                      prefetch={false}
                    >
                      {opportunity.title}
                    </Link>
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <OpportunityRelationshipBadge
                    relationshipType={opportunity.relationshipType}
                  />
                  <EligibilityBadge
                    category={eligibility.category}
                    insufficientInformation={
                      eligibility.insufficientInformation
                    }
                  />
                  <span className="text-xs font-bold text-primary">
                    {opening?.label ??
                      (submittable
                        ? formatOpportunityEnum(opportunity.availabilityStatus)
                        : "Applications unavailable")}
                  </span>
                </div>
                <ListingFacts opportunity={opportunity} />
                {note ? <p className="text-sm leading-6">{note}</p> : null}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                  {submittable && opportunity.opensAt ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock size={15} aria-hidden="true" />
                      {applicationDateLabel(
                        opportunity.opensAt,
                        opening,
                        submittable,
                      )}
                    </span>
                  ) : null}
                  <span>
                    {formatOpportunityEnum(opportunity.verificationStatus)}
                    {verified && opportunity.verificationStatus === "VERIFIED"
                      ? ` · ${verified}`
                      : ""}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {preparable ? (
                    <form action={startApplicationWorkspace}>
                      <input
                        name="opportunityId"
                        type="hidden"
                        value={opportunity.id}
                      />
                      <button className="workspace-action" type="submit">
                        {submittable
                          ? "Start or continue application"
                          : "Start or continue preparation"}
                      </button>
                    </form>
                  ) : null}
                  <FollowOpportunity
                    id={opportunity.id}
                    awaitingOpening={awaitingOpening}
                    following={followReopening}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
      <PaginationControls
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        pathname="/dashboard/student/saved"
        searchParams={{}}
      />
    </div>
  );
}
