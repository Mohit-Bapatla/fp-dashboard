import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  UserRound,
} from "lucide-react";
import Link from "next/link";

import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import {
  FollowOpportunity,
  ReportListing,
} from "./student-opportunity-actions";
import { directoryHref } from "@/lib/student/opportunity-filters";
import { MatchExplanationPanel } from "@/components/matching/match-explanation-panel";
import { EligibilityBadge } from "@/components/opportunities/eligibility-badge";
import {
  ApplicationMaterials,
  DetailBackLink,
  DetailContents,
  OpportunityDescription,
  BeforeApplying,
  OpportunityHeading,
  OpportunitySchedule,
  PublishedRequirements,
} from "@/components/opportunities/opportunity-detail";
import {
  OpportunityRelationshipBadge,
  OpportunityRelationshipDisclaimer,
} from "@/components/opportunities/opportunity-relationship-badge";
import {
  getApplicationMethodLabel,
  OpportunityIllustration,
} from "@/components/opportunities/public-opportunity-card";
import { SaveOpportunity } from "@/components/opportunities/save-opportunity";
import {
  formatOpportunityDate,
  formatOpportunityEnum,
  type OpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import styles from "@/components/opportunities/opportunity-detail.module.css";
import type {
  ApplicationStatus,
  OpportunityType,
  OpportunityVisibility,
} from "@/generated/prisma/enums";
import type { MatchExplanation } from "@/lib/matching/explanations";
import type { MatchScoreResult } from "@/lib/matching/match-score";
import type { EligibilityResult } from "@/lib/matching/opportunity-eligibility";
import type { PublicOpportunity } from "@/lib/public/opportunities";

type StudentOpportunityDetailData = Omit<
  PublicOpportunity,
  "organization" | "cycleLabel"
> & {
  createdAt: Date;
  studentOrganizationName: string | null;
  visibility: OpportunityVisibility;
  organization: {
    name: string;
    website: string | null;
    description: string | null;
  };
};

export type StudentOpportunityApplyState =
  | {
      kind: "alreadyApplied";
      status: ApplicationStatus;
      submittedAt: Date | null;
    }
  | { kind: "canPrepare"; submissionAllowed: boolean }
  | { kind: "workspace"; applicationId: string; submissionAllowed: boolean }
  | { kind: "unavailable" }
  | { kind: "needsProfile" };

export function getStudentOpportunityOnboardingHref(returnTo: string) {
  return `/dashboard/student/onboarding?returnTo=${encodeURIComponent(returnTo)}`;
}

export function StudentOpportunityDetail({
  returnParams,
  applyState,
  opening,
  back,
  canPrepare,
  explanation,
  match,
  opportunity,
  eligibility,
  isSaved,
  followReopening,
  submissionAllowed,
  hasProfile,
}: {
  applyState: StudentOpportunityApplyState;
  opening: OpportunityOpening;
  back: { href: string; label: string };
  returnParams?: URLSearchParams;
  canPrepare: boolean;
  explanation: MatchExplanation | null;
  match: MatchScoreResult | null;
  opportunity: StudentOpportunityDetailData;
  eligibility: EligibilityResult;
  isSaved: boolean;
  followReopening: boolean;
  submissionAllowed: boolean;
  hasProfile: boolean;
}) {
  const isPrivate = opportunity.visibility === "STUDENT_PRIVATE";
  const organizationName =
    opportunity.studentOrganizationName ?? opportunity.organization.name;
  const reported = [
    ...eligibility.blockingReasons,
    ...eligibility.concerns,
    ...eligibility.unknowns,
  ];
  const listed = formatOpportunityDate(
    opportunity.publishedAt ?? opportunity.createdAt,
  );

  return (
    <div className={`fp-studio ${styles.detail}`}>
      <div className={styles.backRow}>
        <DetailBackLink back={back} />
        {!isPrivate && canPrepare ? (
          <Link
            href={`/opportunities/${opportunity.id}`}
            className={styles.back}
            prefetch={false}
          >
            View public preview <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <div className={`${styles.columns} ${styles.lead}`}>
        <OpportunityHeading
          opportunity={opportunity}
          opening={opening}
          submissionAllowed={submissionAllowed}
          organizationName={organizationName}
          summary={opportunity.shortDescription}
          isPrivate={isPrivate}
        >
          {!isPrivate ? (
            <OpportunityRelationshipBadge
              relationshipType={opportunity.relationshipType}
            />
          ) : null}
        </OpportunityHeading>
        <aside
          className={`${styles.panel} ${styles.studentApply}`}
          id="apply"
          aria-labelledby="application-path"
        >
          <p className={styles.actionLabel}>Next step</p>
          <h2 id="application-path">
            {isPrivate
              ? "Private application tracker"
              : getApplicationMethodLabel(opportunity)}
          </h2>
          {!isPrivate && opening ? (
            <p>{opening.message} You can prepare your materials now.</p>
          ) : null}
          {isPrivate ? (
            <p>
              Apply directly with the host. Keep track of your materials,
              deadlines and progress here.
            </p>
          ) : (
            <OpportunityRelationshipDisclaimer
              relationshipType={opportunity.relationshipType}
            />
          )}
          {!isPrivate && submissionAllowed && (
            <BeforeApplying opportunity={opportunity} />
          )}
          <div className={styles.actions}>
            <StudentOpportunityPrimaryActions
              returnParams={returnParams}
              canSave={!isPrivate && (canPrepare || isSaved)}
              isSaved={isSaved}
              opportunityId={opportunity.id}
              privateTracking={isPrivate}
              applyState={applyState}
            />
            {isSaved ? (
              <FollowOpportunity
                id={opportunity.id}
                awaitingOpening={Boolean(opening)}
                openNow={submissionAllowed}
                following={followReopening}
              />
            ) : null}
          </div>
        </aside>
      </div>
      <DetailContents />
      <div className={`${styles.columns} ${styles.article}`}>
        <div>
          <OpportunityDescription opportunity={opportunity} />
          <PublishedRequirements opportunity={opportunity} />
          <OpportunitySchedule opportunity={opportunity} />
          <ApplicationMaterials
            studentEntered={isPrivate}
            opportunity={opportunity}
            opening={opening}
            submissionAllowed={submissionAllowed}
          />
          {!isPrivate && hasProfile ? (
            <ReportListing id={opportunity.id} />
          ) : null}
        </div>
        <aside aria-label="Eligibility and source">
          <section className={styles.panel}>
            <h2>
              {isPrivate
                ? "Your profile and this listing"
                : "Eligibility check"}
            </h2>
            {isPrivate && (
              <p className={styles.small}>
                This comparison uses the information you added. Confirm the
                requirements directly with the host.
              </p>
            )}
            {hasProfile ? (
              <>
                {!isPrivate && (
                  <EligibilityBadge
                    category={eligibility.category}
                    insufficientInformation={
                      eligibility.insufficientInformation
                    }
                  />
                )}
                {eligibility.confirmedMatches.length ? (
                  <ul className="mt-3">
                    {eligibility.confirmedMatches.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
                {reported.length ? (
                  <>
                    <h3 className="mt-4">Check with the host</h3>
                    <ul className="mt-2">
                      {reported.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <p className={styles.small}>
                  The host confirms eligibility. Meeting the listed requirements
                  does not guarantee placement.
                </p>
              </>
            ) : (
              <p>
                Complete your profile to compare the published requirements with
                your grade, location and interests.
              </p>
            )}
            {match && explanation ? (
              <details className="group mt-4 border-t border-border pt-2">
                <summary className="flex min-h-11 list-none items-center justify-between gap-2 font-bold text-primary [&::-webkit-details-marker]:hidden">
                  {isPrivate
                    ? "Compare with my profile"
                    : `Ranking score ${match.score} / 100`}{" "}
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="transition group-open:rotate-180"
                  />
                </summary>
                <p className={styles.small}>
                  {isPrivate && <>Profile comparison · {match.score} / 100. </>}
                  This score reflects how closely the listing matches your
                  profile and resume.
                </p>
                {isPrivate && (
                  <EligibilityBadge
                    category={eligibility.category}
                    insufficientInformation={
                      eligibility.insufficientInformation
                    }
                  />
                )}
                <MatchExplanationPanel explanation={explanation} />
              </details>
            ) : null}
          </section>
          <section id="source" className={styles.panel}>
            <h2>Host and source</h2>
            <h3>{organizationName}</h3>
            {isPrivate ? (
              <p className="mt-2">
                You added these details from an outside source.
              </p>
            ) : opportunity.organization.description ? (
              <p className="mt-2">{opportunity.organization.description}</p>
            ) : null}
            <p className={styles.small}>
              {isPrivate ? "Added" : "Published"} {listed}
            </p>
            {!isPrivate && opportunity.lastVerifiedAt ? (
              <p className="mt-1 flex items-center gap-2 text-sm text-primary">
                <BadgeCheck size={16} aria-hidden="true" />
                Last verified{" "}
                {formatOpportunityDate(opportunity.lastVerifiedAt)}
              </p>
            ) : null}
            <div className={styles.actions}>
              {opportunity.officialSourceUrl ? (
                <a
                  className="workspace-secondary"
                  href={opportunity.officialSourceUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {isPrivate ? "Student-provided source" : "Official source"}{" "}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ) : (
                <p>
                  {isPrivate
                    ? "Student-provided source unavailable"
                    : "Official source unavailable"}
                </p>
              )}
              {!isPrivate &&
              submissionAllowed &&
              opportunity.officialApplicationUrl ? (
                <a
                  className="workspace-secondary"
                  data-discover="application-click"
                  href={opportunity.officialApplicationUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Official application{" "}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ) : null}
              {!isPrivate &&
              opportunity.organization.website &&
              opportunity.organization.website !==
                opportunity.officialSourceUrl &&
              !(
                submissionAllowed &&
                opportunity.organization.website ===
                  opportunity.officialApplicationUrl
              ) ? (
                <a
                  className="workspace-secondary"
                  href={opportunity.organization.website}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Visit website <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function StudentOpportunityPrimaryActions({
  returnParams = new URLSearchParams(),
  applyState,
  privateTracking = false,
  canSave,
  isSaved,
  opportunityId,
}: {
  applyState: StudentOpportunityApplyState;
  privateTracking?: boolean;
  canSave: boolean;
  returnParams?: URLSearchParams;
  isSaved: boolean;
  opportunityId: string;
}) {
  const detailPath = `/dashboard/student/opportunities/${opportunityId}`;
  return (
    <>
      <ApplyCallToAction
        opportunityId={opportunityId}
        state={applyState}
        privateTracking={privateTracking}
        applyHref={directoryHref(detailPath + "/apply", returnParams)}
      />
      {!canSave ? null : applyState.kind === "needsProfile" ? (
        <Link
          className="workspace-secondary"
          href={getStudentOpportunityOnboardingHref(
            directoryHref(detailPath, returnParams),
          )}
        >
          <UserRound aria-hidden="true" size={16} />
          Complete profile to save
        </Link>
      ) : (
        <SaveOpportunity
          id={opportunityId}
          saved={isSaved}
          title="this opportunity"
        />
      )}
    </>
  );
}

function ApplyCallToAction({
  applyHref,
  opportunityId,
  state,
  privateTracking,
}: {
  privateTracking: boolean;
  opportunityId: string;
  state: StudentOpportunityApplyState;
  applyHref: string;
}) {
  switch (state.kind) {
    case "alreadyApplied":
      return (
        <div>
          <p className="flex items-center gap-2 font-bold">
            <CheckCircle2 aria-hidden="true" size={17} />
            {state.submittedAt
              ? `Submitted ${formatOpportunityDate(state.submittedAt)}`
              : `Application ${formatOpportunityEnum(state.status).toLowerCase()}`}
          </p>
          {!state.submittedAt ? (
            <p>Submission has not been recorded for this application.</p>
          ) : null}
          <Link
            className="workspace-action mt-3"
            href="/dashboard/student/applications"
            prefetch={false}
          >
            View my applications
          </Link>
        </div>
      );
    case "unavailable":
      return <p className="font-bold">Applications are not currently open.</p>;
    case "workspace":
      return (
        <Link
          className="workspace-action"
          href={`/dashboard/student/applications/${state.applicationId}`}
          prefetch={false}
        >
          {privateTracking
            ? "Open private tracker"
            : state.submissionAllowed
              ? "Continue application"
              : "Continue preparation"}
        </Link>
      );
    case "needsProfile":
      return (
        <Link
          className="workspace-action"
          href={getStudentOpportunityOnboardingHref(applyHref)}
        >
          <UserRound aria-hidden="true" size={16} />
          Complete profile to prepare
        </Link>
      );
    case "canPrepare":
      return (
        <form action={startApplicationWorkspace}>
          <input name="opportunityId" type="hidden" value={opportunityId} />
          <button className="workspace-action" type="submit">
            {privateTracking
              ? "Start private tracker"
              : state.submissionAllowed
                ? "Start application"
                : "Start preparation"}{" "}
            <ArrowRight aria-hidden="true" size={16} />
          </button>
        </form>
      );
  }
}

export function SimilarOpportunities({
  listings,
}: {
  listings: {
    id: string;
    organization: { name: string };
    similarity: number;
    specialty: string | null;
    title: string;
    type: OpportunityType;
  }[];
}) {
  return (
    <section className={`fp-studio ${styles.related}`}>
      <h2>Similar published opportunities</h2>
      <div className={styles.similar}>
        {listings.map((item) => (
          <Link
            className={styles.similarItem}
            key={item.id}
            href={`/dashboard/student/opportunities/${item.id}`}
            prefetch={false}
          >
            <OpportunityIllustration type={item.type} />
            <div>
              <h3>{item.title}</h3>
              <p>{item.organization.name}</p>
              <p>
                {formatOpportunityEnum(item.type)}
                {item.specialty ? ` · ${item.specialty}` : ""} ·{" "}
                {Math.round(item.similarity * 100)}% text similarity
              </p>
            </div>
            <ArrowRight aria-hidden size={19} />
          </Link>
        ))}
      </div>
    </section>
  );
}
