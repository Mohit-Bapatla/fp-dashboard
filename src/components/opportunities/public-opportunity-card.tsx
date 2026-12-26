import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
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
  educationLabel,
  formatOpportunityEnum,
  getOpportunityOpening,
  opportunityLocation,
} from "./opportunity-presentation";
import { SaveOpportunity } from "./save-opportunity";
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
  ApplicationPath;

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
  const Icon = action.kind === "dashboard" ? LayoutDashboard : Bookmark;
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
      <Icon aria-hidden="true" size={17} />
      <span>{label}</span>
    </Link>
  );
}

type ListingFacts = Omit<OpportunitySummary, "organization">;

export function ListingFacts({
  opportunity,
}: {
  opportunity: Pick<
    ListingFacts,
    | "minimumAge"
    | "maximumAge"
    | "acceptedGradeLevels"
    | "location"
    | "city"
    | "state"
    | "country"
    | "remoteType"
    | "deadline"
    | "isRolling"
    | "availabilityStatus"
    | "paidStatus"
  >;
}) {
  const age = ageLabel(opportunity.minimumAge, opportunity.maximumAge);
  const location = opportunityLocation(opportunity);
  return (
    <dl className={styles.facts}>
      <div>
        <dt>
          <MapPin size={16} aria-hidden="true" />
          <span className="sr-only">Location and format</span>
        </dt>
        <dd>
          {location}
          {opportunity.remoteType && opportunity.remoteType !== location
            ? ` · ${opportunity.remoteType}`
            : ""}
        </dd>
      </div>
      <div>
        <dt>
          <GraduationCap size={16} aria-hidden="true" />
          <span className="sr-only">Education and age requirements</span>
        </dt>
        <dd>
          {educationLabel(opportunity.acceptedGradeLevels)}
          {age ? (
            <>
              {" "}
              · <span className="whitespace-nowrap">{age}</span>
            </>
          ) : null}
        </dd>
      </div>
      <div>
        <dt>
          <CalendarDays size={16} aria-hidden="true" />
          <span className="sr-only">Application deadline</span>
        </dt>
        <dd>{deadlineLabel(opportunity)}</dd>
      </div>
      <div>
        <dt>
          <Coins size={16} aria-hidden="true" />
          <span className="sr-only">Compensation</span>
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
      className={styles.art}
    />
  );
}

export function PublicOpportunityCard({
  children,
  eligibility,
  now,
  opportunity,
  scope = "public",
  viewerRole = null,
  saved,
  params,
}: {
  children?: ReactNode;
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
  const detailHref = directoryHref(path, query);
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
            <OpportunityIllustration type={opportunity.type} />
            <div>
              <span>{formatOpportunityEnum(opportunity.type)}</span>
              <span>
                <BadgeCheck size={14} aria-hidden="true" />
                Verified listing
              </span>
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
          <p className={styles.org}>{opportunity.organization.name}</p>
          <h3 id={`listing-title-${opportunity.id}`}>
            <Link href={detailHref} prefetch={false}>
              {opportunity.title}
            </Link>
          </h3>
          {opportunity.shortDescription || opportunity.description ? (
            <p className={styles.description}>
              {opportunity.shortDescription || opportunity.description}
            </p>
          ) : null}
        </div>
        {eligibility || opening || opportunity.specialty ? (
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
            {opportunity.specialty ? (
              <span>{opportunity.specialty}</span>
            ) : null}
          </div>
        ) : null}
        <ListingFacts opportunity={opportunity} />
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
        </div>
      </div>
    </article>
  );
}
