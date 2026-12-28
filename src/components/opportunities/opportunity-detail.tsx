import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Coins,
  GraduationCap,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { PublicOpportunity } from "@/lib/public/opportunities";
import { formatGradeLevelCode } from "@/lib/matching/grade-levels";
import {
  ageLabel,
  applicationDateLabel,
  deadlineLabel,
  educationLabel,
  formatOpportunityDate,
  formatOpportunityEnum,
  type OpportunityOpening,
  opportunityLocation,
  requirementLabel,
} from "./opportunity-presentation";
import { OpportunityIllustration } from "./public-opportunity-card";
import styles from "./opportunity-detail.module.css";

type Overview = Pick<
  PublicOpportunity,
  | "type"
  | "verificationStatus"
  | "title"
  | "specialty"
  | "availabilityStatus"
  | "location"
  | "city"
  | "state"
  | "country"
  | "remoteType"
  | "deadline"
  | "isRolling"
  | "paidStatus"
  | "acceptedGradeLevels"
>;

export function DetailBackLink({
  back,
}: {
  back: { href: string; label: string };
}) {
  return (
    <Link className={styles.back} href={back.href} prefetch={false}>
      <ArrowLeft size={16} aria-hidden="true" />
      {back.label}
    </Link>
  );
}

export function OpportunityHeading({
  opportunity,
  opening,
  submissionAllowed,
  organizationName,
  summary,
  children,
  isPrivate = false,
}: {
  opportunity: Overview;
  opening: OpportunityOpening;
  submissionAllowed: boolean;
  organizationName: string;
  summary?: string | null;
  children?: ReactNode;
  isPrivate?: boolean;
}) {
  const verified = !isPrivate && opportunity.verificationStatus === "VERIFIED";
  return (
    <header className={styles.heading}>
      <div className={styles.category}>
        <OpportunityIllustration size={62} type={opportunity.type} />
        <div>
          <p className="fp-overline">
            {formatOpportunityEnum(opportunity.type)}
            {opportunity.specialty ? ` · ${opportunity.specialty}` : ""}
          </p>
          <div className={styles.meta}>
            {verified ? (
              <span>
                <BadgeCheck size={15} aria-hidden="true" />
                Verified listing
              </span>
            ) : isPrivate ? (
              <span className="text-warning">Private · Not verified by FP</span>
            ) : (
              <span>
                {formatOpportunityEnum(opportunity.verificationStatus)}
              </span>
            )}
            <span>
              {opening?.label ??
                (submissionAllowed
                  ? formatOpportunityEnum(opportunity.availabilityStatus)
                  : "Applications unavailable")}
            </span>
            {children}
          </div>
        </div>
      </div>
      <h1>{opportunity.title}</h1>
      <p className={styles.organization}>{organizationName}</p>
      {summary ? <p className={styles.description}>{summary}</p> : null}
      <dl className={styles.facts} aria-label="Opportunity facts">
        <div>
          <dt>
            <MapPin size={17} aria-hidden="true" />
            <span className="sr-only">Location</span>
          </dt>
          <dd>{opportunityLocation(opportunity)}</dd>
        </div>
        <div>
          <dt>
            <BriefcaseBusiness size={17} aria-hidden="true" />
            <span className="sr-only">Format</span>
          </dt>
          <dd>{opportunity.remoteType || "Format not listed"}</dd>
        </div>
        <div>
          <dt>
            <CalendarDays size={17} aria-hidden="true" />
            <span className="sr-only">Deadline</span>
          </dt>
          <dd>{deadlineLabel(opportunity)}</dd>
        </div>
        <div>
          <dt>
            <Coins size={17} aria-hidden="true" />
            <span className="sr-only">Compensation</span>
          </dt>
          <dd>{opportunity.paidStatus || "Compensation not listed"}</dd>
        </div>
        <div>
          <dt>
            <GraduationCap size={17} aria-hidden="true" />
            <span className="sr-only">Education</span>
          </dt>
          <dd>{educationLabel(opportunity.acceptedGradeLevels)}</dd>
        </div>
      </dl>
    </header>
  );
}

export function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function DetailFacts({
  facts,
}: {
  facts: [string, string | null | undefined][];
}) {
  const available = facts.filter(([, value]) => Boolean(value));
  return available.length ? (
    <dl className={styles.list}>
      {available.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  ) : null;
}

type Requirements = Pick<
  PublicOpportunity,
  | "eligibilityRequirements"
  | "acceptedGradeLevels"
  | "minimumAge"
  | "maximumAge"
  | "minimumGpa"
  | "requiredExperience"
  | "requiredCertifications"
  | "residencyRequirement"
  | "citizenshipRequirement"
  | "geographicScope"
  | "parentPermissionRequired"
  | "workAuthorizationRequired"
  | "eligibilityUnknowns"
>;

export function PublishedRequirements({
  opportunity,
}: {
  opportunity: Requirements;
}) {
  const required = (value: boolean | null) =>
    value == null ? null : value ? "Required" : "Not required";
  return (
    <DetailSection title="Eligibility requirements">
      {opportunity.eligibilityRequirements ? (
        <p>{opportunity.eligibilityRequirements}</p>
      ) : null}
      <DetailFacts
        facts={[
          [
            "Accepted levels",
            opportunity.acceptedGradeLevels
              .map(formatGradeLevelCode)
              .join(", ") || "Not listed",
          ],
          ["Age", ageLabel(opportunity.minimumAge, opportunity.maximumAge)],
          ["Minimum GPA", opportunity.minimumGpa?.toString()],
          ["Experience", opportunity.requiredExperience],
          ["Certifications", opportunity.requiredCertifications.join(", ")],
          ["Residency", opportunity.residencyRequirement],
          ["Citizenship", opportunity.citizenshipRequirement],
          ["Geographic scope", opportunity.geographicScope],
          ["Parent permission", required(opportunity.parentPermissionRequired)],
          [
            "Work authorization",
            required(opportunity.workAuthorizationRequired),
          ],
        ]}
      />
      {opportunity.eligibilityUnknowns.length ? (
        <div className={styles.confirm}>
          <h3>Details to confirm with the host</h3>
          <ul>
            {opportunity.eligibilityUnknowns.map((item) => (
              <li key={item}>{requirementLabel(item)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </DetailSection>
  );
}

type Schedule = Pick<
  PublicOpportunity,
  | "startsAt"
  | "endsAt"
  | "estimatedWeeklyHours"
  | "scheduleRequirements"
  | "transportationNotes"
  | "capacity"
>;

export function OpportunitySchedule({
  opportunity,
}: {
  opportunity: Schedule;
}) {
  const hours = opportunity.estimatedWeeklyHours;
  const facts: [string, string | null][] = [
    ["Starts", formatOpportunityDate(opportunity.startsAt)],
    ["Ends", formatOpportunityDate(opportunity.endsAt)],
    [
      "Weekly commitment",
      hours != null ? `${hours} ${hours === 1 ? "hour" : "hours"}` : null,
    ],
    ["Schedule", opportunity.scheduleRequirements],
    ["Transportation", opportunity.transportationNotes],
    [
      "Capacity",
      opportunity.capacity != null
        ? `${opportunity.capacity} participants`
        : null,
    ],
  ];
  return facts.some(([, value]) => value) ? (
    <DetailSection title="Schedule and program dates">
      <DetailFacts facts={facts} />
    </DetailSection>
  ) : null;
}

type Materials = Pick<
  PublicOpportunity,
  | "applicationInstructions"
  | "requiredDocuments"
  | "opensAt"
  | "estimatedApplicationMinutes"
  | "essayQuestionCount"
>;

export function ApplicationMaterials({
  opportunity,
  opening,
  submissionAllowed,
}: {
  opportunity: Materials;
  opening: OpportunityOpening;
  submissionAllowed: boolean;
}) {
  return (
    <DetailSection title="How to apply">
      {opportunity.applicationInstructions ? (
        <p>{opportunity.applicationInstructions}</p>
      ) : null}
      <DetailFacts
        facts={[
          [
            "Applications",
            applicationDateLabel(
              opportunity.opensAt,
              opening,
              submissionAllowed,
            ),
          ],
          [
            "Estimated time",
            opportunity.estimatedApplicationMinutes != null
              ? `${opportunity.estimatedApplicationMinutes} minutes`
              : null,
          ],
          ["Essay questions", opportunity.essayQuestionCount?.toString()],
        ]}
      />
      <h3>Required documents</h3>
      {opportunity.requiredDocuments.length > 0 ? (
        <ul>
          {opportunity.requiredDocuments.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>
          No required documents are listed. Check with the host before applying.
        </p>
      )}
    </DetailSection>
  );
}
