import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, CalendarClock } from "lucide-react";

import { startApplicationWorkspace } from "@/app/dashboard/student/applications/workspace-actions";
import { FollowOpportunity } from "@/components/student/student-opportunity-actions";
import { getStudentOpportunityOnboardingHref } from "@/components/student/student-opportunity-detail";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import type { EligibilityResult } from "@/lib/matching/opportunity-eligibility";
import {
  isOpportunityPreparable,
  isOpportunitySubmittable,
} from "@/lib/opportunities/student-visibility";
import type { getStudentSavedPage } from "@/lib/student/saved-page";
import { ComparisonProvider, ComparisonSlot, CompareButton } from "./compare";
import { EligibilityBadge } from "./eligibility-badge";
import { OpportunityRelationshipBadge } from "./opportunity-relationship-badge";
import {
  applicationDateLabel,
  formatOpportunityDate,
  formatOpportunityEnum,
  getOpportunityOpening,
} from "./opportunity-presentation";
import { RestoreListingPosition } from "./public-opportunity-filter-history-sync";
import {
  ListingFacts,
  OpportunityIllustration,
  comparisonItem,
} from "./public-opportunity-card";
import { SaveOpportunity } from "./save-opportunity";
import styles from "./student-browser.module.css";

type SavedPage = Awaited<ReturnType<typeof getStudentSavedPage>>;
type SavedListing = SavedPage["items"][number]["opportunity"];

type Entry = {
  opportunity: SavedListing;
  eligibility: EligibilityResult;
  followReopening: boolean;
};

const browse = "/dashboard/student/opportunities";

export function StudentShortlist({
  now,
  entries,
  hasProfile,
  pagination,
}: {
  now: Date;
  entries: Entry[];
  hasProfile: boolean;
  pagination?: Omit<SavedPage, "items">;
}) {
  const {
    page,
    totalCount,
    totalPages,
    alerts: following,
  } = pagination ?? {
    page: 1,
    totalCount: entries.length,
    totalPages: 1,
    alerts: entries.filter((entry) => entry.followReopening).length,
  };
  return (
    <div className={`fp-studio ${styles.shortlist}`}>
      <RestoreListingPosition />
      <header className={styles.mast}>
        <div>
          <h1>
            Saved <em>opportunities</em>
          </h1>
          {!!entries.length && (
            <p>
              {totalCount.toLocaleString("en-US")} saved
              <span>
                <Bell size={15} aria-hidden />
                {following.toLocaleString("en-US")} with alerts on
              </span>
            </p>
          )}
        </div>
        {!!entries.length && (
          <Link className={styles.add} href={browse}>
            Browse opportunities <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </header>
      {!entries.length ? (
        <section className={styles.empty}>
          <Image
            src="/model/guide/cardfile-sm.webp"
            width={440}
            height={290}
            alt=""
            unoptimized
          />
          <div>
            <h2>
              {hasProfile
                ? "No saved opportunities yet"
                : "Complete your profile to save"}
            </h2>
            <p>
              {hasProfile
                ? "Choose Save on a listing to compare programs here, follow opening dates and prepare your application."
                : "Your student profile connects the listings you save with your eligibility and application plans."}
            </p>
            <Link
              className="workspace-action"
              href={
                hasProfile
                  ? browse
                  : getStudentOpportunityOnboardingHref(browse)
              }
            >
              {hasProfile ? "Browse opportunities" : "Complete profile"}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
      ) : (
        <ComparisonProvider
          key={totalCount}
          visibleIds={entries.map(({ opportunity }) => opportunity.id)}
        >
          <ComparisonSlot />
          {entries.map((entry) => (
            <SavedEntry
              key={entry.opportunity.id}
              entry={entry}
              now={now}
              page={page}
              compare={totalCount > 1}
            />
          ))}
        </ComparisonProvider>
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

function SavedEntry({
  entry: { opportunity, eligibility, followReopening },
  now,
  compare,
  page,
}: {
  entry: Entry;
  now: Date;
  compare: boolean;
  page: number;
}) {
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
  const availability =
    opening?.label ??
    (submittable
      ? formatOpportunityEnum(opportunity.availabilityStatus)
      : "Applications unavailable");
  const source = page === 1 ? "from=saved" : `from=saved&page=${page}`;
  const href = `${browse}/${opportunity.id}?${source}`;
  return (
    <article
      className={styles.entry}
      id={`listing-${opportunity.id}`}
      aria-labelledby={`saved-${opportunity.id}`}
    >
      <div className={styles.cover}>
        <div>
          <OpportunityIllustration type={opportunity.type} size={56} />
          {formatOpportunityEnum(opportunity.type)}
        </div>
        <SaveOpportunity
          id={opportunity.id}
          saved
          title={opportunity.title}
          removeLabel="Remove"
        />
      </div>
      <div className={styles.summary}>
        <p>{opportunity.organization.name}</p>
        <h2 id={`saved-${opportunity.id}`}>
          <Link href={href} prefetch={false}>
            {opportunity.title}
          </Link>
        </h2>
        <div className={styles.labels}>
          <OpportunityRelationshipBadge
            relationshipType={opportunity.relationshipType}
          />
          <EligibilityBadge
            category={eligibility.category}
            insufficientInformation={eligibility.insufficientInformation}
          />
        </div>
        {note && <p className={styles.note}>{note}</p>}
      </div>
      <div className={styles.facts}>
        <strong>{availability}</strong>
        <ListingFacts opportunity={opportunity} href={href} />
        <p>
          {submittable && opportunity.opensAt && (
            <span>
              <CalendarClock size={15} aria-hidden />
              {applicationDateLabel(opportunity.opensAt, opening, submittable)}
            </span>
          )}
          <span>
            {formatOpportunityEnum(opportunity.verificationStatus)}
            {verified && opportunity.verificationStatus === "VERIFIED"
              ? ` · ${verified}`
              : ""}
          </span>
        </p>
      </div>
      <div className={styles.actions}>
        {preparable && (
          <form action={startApplicationWorkspace}>
            <input name="opportunityId" type="hidden" value={opportunity.id} />
            <button className="workspace-action" type="submit">
              {submittable
                ? "Start or continue application"
                : "Start or continue preparation"}
            </button>
          </form>
        )}
        <FollowOpportunity
          id={opportunity.id}
          awaitingOpening={awaitingOpening}
          openNow={submittable}
          following={followReopening}
        />
        {compare && (
          <CompareButton
            item={comparisonItem(opportunity, now, href, availability)}
          />
        )}
      </div>
      {compare && <ComparisonSlot id={opportunity.id} />}
    </article>
  );
}
