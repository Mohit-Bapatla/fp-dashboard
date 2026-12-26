import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Coins,
  GraduationCap,
  LayoutDashboard,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { type AppRole, getDashboardPathForRole } from "@/lib/auth/roles";
import type { EligibilityResult } from "@/lib/matching/opportunity-eligibility";
import type { PublicOpportunity } from "@/lib/public/opportunities";
import { getEffectiveApplicationMethod } from "@/lib/student/application-workspace";
import {
  directoryHref,
  directoryPath,
  type DirectoryScope,
} from "@/lib/student/opportunity-filters";
import { EligibilityBadge } from "./eligibility-badge";
import {
  ageLabel,
  deadlineLabel,
  listingEducationLabel,
  linkEducationDetails,
  listingExcerpt,
  formatOpportunityEnum,
  getOpportunityOpening,
  opportunityLocation,
} from "./opportunity-presentation";
import { SaveOpportunity } from "./save-opportunity";
import { SaveHeart } from "./save-heart";
import { CompareButton, ComparisonSlot, type ComparisonItem } from "./compare";
import styles from "./opportunity-card.module.css";

export {
  formatOpportunityDate,
  formatOpportunityEnum,
} from "./opportunity-presentation";

type ApplicationPath = Pick<
  PublicOpportunity,
  "applicationMethod" | "relationshipType"
>;
export type OpportunitySummary = Pick<
  PublicOpportunity,
  | "id"
  | "organization"
  | "title"
  | "type"
  | "description"
  | "shortDescription"
  | "availabilityStatus"
  | "opensAt"
  | "location"
  | "city"
  | "state"
  | "country"
  | "remoteType"
  | "deadline"
  | "isRolling"
  | "acceptedGradeLevels"
  | "minimumAge"
  | "maximumAge"
  | "paidStatus"
  | "specialty"
> &
  ApplicationPath & {
    eligibilityRequirements?: string | null;
    hasEligibilityRequirements?: boolean;
  };

export function getPublicApplicationMethod(opportunity: ApplicationPath) {
  return getEffectiveApplicationMethod(
    opportunity.relationshipType,
    opportunity.applicationMethod,
  );
}

export function getApplicationMethodLabel(opportunity: ApplicationPath) {
  const method = getPublicApplicationMethod(opportunity);
  return method === "FP_INTERNAL"
    ? "Apply through FP"
    : method === "FP_REFERRAL"
      ? "FP introduction"
      : "External application";
}

export function getPublicOpportunityCardAction(
  opportunityId: string,
  viewerRole: AppRole | null,
  params = new URLSearchParams(),
) {
  const dashboardHref = directoryHref(
    `/dashboard/student/opportunities/${opportunityId}`,
    params,
  );
  if (!viewerRole) {
    return {
      href: `/sign-in?redirect_url=${encodeURIComponent(dashboardHref)}`,
      kind: "sign-in" as const,
      label: "Sign in to save",
    };
  }
  if (viewerRole === "STUDENT") {
    return {
      href: dashboardHref,
      kind: "save" as const,
      label: "Save in dashboard",
    };
  }
  return {
    href: getDashboardPathForRole(viewerRole),
    kind: "dashboard" as const,
    label: "Open your dashboard",
  };
}

export function ListingSave({
  params,
  opportunity,
  viewerRole,
  saved,
}: {
  opportunity: Pick<PublicOpportunity, "id" | "title">;
  params?: URLSearchParams;
  viewerRole: AppRole | null;
  saved?: boolean;
}) {
  if (viewerRole === "STUDENT" && saved !== undefined) {
    return (
      <SaveOpportunity
        id={opportunity.id}
        title={opportunity.title}
        saved={saved}
      />
    );
  }
  const action = getPublicOpportunityCardAction(
    opportunity.id,
    viewerRole,
    params,
  );

  const needsProfile = action.kind === "save";
  const label = needsProfile ? "Set up to save" : action.label;
  const href = needsProfile
    ? `/dashboard/student/onboarding?returnTo=${encodeURIComponent(action.href)}`
    : action.href;
  return (
    <Link
      className={styles.prompt}
      aria-label={
        action.kind === "dashboard" ? label : `${label} ${opportunity.title}`
      }
      href={href}
      prefetch={false}
    >
      {action.kind === "dashboard" ? (
        <LayoutDashboard aria-hidden="true" size={17} />
      ) : (
        <SaveHeart />
      )}
      <span>{label}</span>
    </Link>
  );
}

type ListingFacts = Omit<OpportunitySummary, "organization">;

type ComparisonFacts = Omit<ListingFacts, "description" | "shortDescription"> &
  Partial<Pick<ListingFacts, "description" | "shortDescription">>;

function locationLabel(opportunity: ComparisonFacts) {
  const location = opportunityLocation(opportunity);
  return opportunity.remoteType && opportunity.remoteType !== location
    ? `${location} · ${opportunity.remoteType}`
    : location;
}

function specialtyLabel(opportunity: Pick<ListingFacts, "type" | "specialty">) {
  const specialty = opportunity.specialty?.trim();
  return specialty && specialty.toUpperCase() !== opportunity.type
    ? specialty
    : null;
}

export function comparisonItem(
  opportunity: ComparisonFacts & { organization: { name: string } },
  now: Date,
  href: string,
  availability?: string,
): ComparisonItem {
  const age = ageLabel(opportunity.minimumAge, opportunity.maximumAge);
  return {
    id: opportunity.id,
    title: opportunity.title,
    host: opportunity.organization.name,
    href,
    type: [formatOpportunityEnum(opportunity.type), specialtyLabel(opportunity)]
      .filter(Boolean)
      .join(" · "),
    availability:
      availability ??
      getOpportunityOpening(opportunity, now)?.label ??
      formatOpportunityEnum(opportunity.availabilityStatus),
    deadline: deadlineLabel(opportunity),
    location: locationLabel(opportunity),
    ...(linkEducationDetails(opportunity) && { linkEducation: true }),
    education: [listingEducationLabel(opportunity), age]
      .filter(Boolean)
      .join(" · "),
    money: opportunity.paidStatus || "Check with host",
    application: getApplicationMethodLabel(opportunity),
  };
}

export function ListingFacts({
  opportunity,
  href,
}: {
  opportunity: ComparisonFacts;
  href: string;
}) {
  const age = ageLabel(opportunity.minimumAge, opportunity.maximumAge);
  return (
    <dl className={styles.facts}>
      <div>
        <dt>
          <MapPin size={16} aria-hidden="true" />
          <span className="sr-only">Location and format</span>
        </dt>
        <dd>{locationLabel(opportunity)}</dd>
      </div>
      <div>
        <dt>
          <GraduationCap size={16} aria-hidden="true" />
          <span className="sr-only">Education and age requirements</span>
        </dt>
        <dd>
          {linkEducationDetails(opportunity) ? (
            <Link
              href={href + "#requirements"}
              prefetch={false}
              className="font-semibold underline underline-offset-4"
            >
              {listingEducationLabel(opportunity)}
              <span className="sr-only"> for {opportunity.title}</span>
            </Link>
          ) : (
            listingEducationLabel(opportunity)
          )}
          {age ? (
            <>
              {" "}
              · <span className="whitespace-nowrap">{age}</span>
            </>
          ) : null}
        </dd>
      </div>
      <div className={styles.due}>
        <dt>
          <CalendarDays size={16} aria-hidden="true" />
          <span className="sr-only">Application deadline</span>
        </dt>
        <dd>{deadlineLabel(opportunity)}</dd>
      </div>
      <div
        className={
          opportunity.paidStatus === "Fee required" ? styles.fee : undefined
        }
      >
        <dt>
          <Coins size={16} aria-hidden="true" />
          <span className="sr-only">Pay or cost</span>
        </dt>
        <dd>{opportunity.paidStatus || "Compensation not listed"}</dd>
      </div>
    </dl>
  );
}

export function OpportunityIllustration({
  type,
  size = 48,
}: {
  type: PublicOpportunity["type"];
  size?: number;
}) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      src={`/model/guide/${type.toLowerCase()}.webp`}
      width={size}
      height={size}
      unoptimized
      loading="eager"
      className={styles.art}
    />
  );
}

export function PublicOpportunityCard({
  children,
  compare = false,
  eligibility,
  now,
  opportunity,
  scope = "public",
  viewerRole = null,
  saved,
  params,
}: {
  children?: ReactNode;
  compare?: boolean;
  eligibility?: EligibilityResult | null;
  now: Date;
  opportunity: ListingFacts & { organization: { name: string } };
  scope?: DirectoryScope;
  viewerRole?: AppRole | null;
  saved?: boolean;
  params?: URLSearchParams;
}) {
  const path = `${directoryPath(scope)}/${opportunity.id}`;
  const query = params ?? new URLSearchParams();
  // Only the directory passes its search params. Explicitly mark its
  // unfiltered first page, so a return can focus this card. Related cards,
  // canonical URLs, copied links and sign-in destinations stay clean.
  const detailHref =
    scope === "public" && params && !params.size
      ? directoryHref(path, new URLSearchParams({ page: "1" }))
      : directoryHref(path, query);
  const summary = opportunity.shortDescription || opportunity.description;
  const specialty = specialtyLabel(opportunity);
  const opening = getOpportunityOpening(opportunity, now);
  const applyHref =
    scope === "student"
      ? directoryHref(path + "/apply", query)
      : detailHref + "#apply";
  return (
    <article
      id={`listing-${opportunity.id}`}
      aria-labelledby={`listing-title-${opportunity.id}`}
      className={styles.card}
    >
      <div className={styles.content}>
        <div className={styles.top}>
          <div className={styles.kind}>
            <OpportunityIllustration type={opportunity.type} size={54} />
            <div>
              <span>{formatOpportunityEnum(opportunity.type)}</span>
              {specialty && <span>{specialty}</span>}
            </div>
          </div>
          <ListingSave
            params={query}
            opportunity={opportunity}
            saved={saved}
            viewerRole={viewerRole}
          />
        </div>
        <div className={styles.summary}>
          <p className={styles.org}>
            {opportunity.organization.name}{" "}
            <span title="Verified listing">
              <BadgeCheck size={15} aria-hidden="true" />
              <span className="sr-only">Verified listing</span>
            </span>
          </p>
          <h3 id={`listing-title-${opportunity.id}`}>
            <Link href={detailHref} prefetch={false}>
              {opportunity.title}
            </Link>
          </h3>
          {summary ? (
            <p className={styles.description}>{listingExcerpt(summary)}</p>
          ) : null}
        </div>
        <div className={styles.information}>
          {eligibility || opening ? (
            <div className={styles.labels}>
              {opening ? (
                <span className="text-warning">{opening.label}</span>
              ) : null}
              {eligibility ? (
                <EligibilityBadge
                  category={eligibility.category}
                  insufficientInformation={eligibility.insufficientInformation}
                />
              ) : null}
            </div>
          ) : null}
          <ListingFacts opportunity={opportunity} href={detailHref} />
        </div>
        {children}
        <div className={styles.foot}>
          <Link href={detailHref} className={styles.details} prefetch={false}>
            View details
            <span className="sr-only"> for {opportunity.title}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link href={applyHref} className={styles.how} prefetch={false}>
            {opening
              ? "How to prepare"
              : getApplicationMethodLabel(opportunity)}
            <span className="sr-only"> for {opportunity.title}</span>
          </Link>
          {compare && (
            <CompareButton
              item={comparisonItem(opportunity, now, detailHref)}
            />
          )}
        </div>
      </div>
      {compare && <ComparisonSlot id={opportunity.id} />}
    </article>
  );
}
