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
  listingEducationLabel,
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
  | "minimumAge"
  | "maximumAge"
  | "lastVerifiedAt"
  | "acceptedGradeLevels"
  | "eligibilityRequirements"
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
  const age = ageLabel(opportunity.minimumAge, opportunity.maximumAge);
  const verified = !isPrivate && opportunity.verificationStatus === "VERIFIED";
  return (
    <header className={styles.heading}>
      <div className={styles.category}>
        <OpportunityIllustration size={86} type={opportunity.type} />
        <div>
          <p className={styles.type}>
            {formatOpportunityEnum(opportunity.type)}
            {opportunity.specialty ? ` · ${opportunity.specialty}` : ""}
          </p>
          <div className={styles.meta}>
            {verified ? (
              <span>
                <BadgeCheck size={15} aria-hidden="true" />
                {opportunity.lastVerifiedAt
                  ? `Verified ${formatOpportunityDate(opportunity.lastVerifiedAt)}`
                  : "Verified listing"}
              </span>
            ) : isPrivate ? (
              <span className="text-warning">Private · Not verified by FP</span>
            ) : (
              <span>
                {formatOpportunityEnum(opportunity.verificationStatus)}
              </span>
            )}
            <span>
              {isPrivate
                ? "Confirm dates with the host"
                : (opening?.label ??
                  (submissionAllowed
                    ? formatOpportunityEnum(opportunity.availabilityStatus)
                    : "Applications unavailable"))}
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
            <span>Location</span>
          </dt>
          <dd>{opportunityLocation(opportunity)}</dd>
        </div>
        <div>
          <dt>
            <BriefcaseBusiness size={17} aria-hidden="true" />
            <span>Format</span>
          </dt>
          <dd>{opportunity.remoteType || "Format not listed"}</dd>
        </div>
        <div>
          <dt>
            <CalendarDays size={17} aria-hidden="true" />
            <span>{isPrivate ? "Deadline you entered" : "Deadline"}</span>
          </dt>
          <dd>{deadlineLabel(opportunity)}</dd>
        </div>
        <div>
          <dt>
            <Coins size={17} aria-hidden="true" />
            <span>Pay or cost</span>
          </dt>
          <dd
            className={
              opportunity.paidStatus === "Fee required" ? styles.fee : undefined
            }
          >
            {opportunity.paidStatus || "Check with host"}
          </dd>
        </div>
        <div>
          <dt>
            <GraduationCap size={17} aria-hidden="true" />
            <span>Education and age</span>
          </dt>
          <dd>
            {opportunity.acceptedGradeLevels.length ? (
              listingEducationLabel(opportunity)
            ) : (
              <a href="#requirements" className={styles.checkGrades}>
                {listingEducationLabel(opportunity)}
              </a>
            )}
            {age && ` · ${age}`}
          </dd>
        </div>
      </dl>
      {opportunity.paidStatus !== "Free" && (
        <p className={styles.costNote}>
          {opportunity.paidStatus === "Fee required"
            ? "Ask the host for the full cost and any fee waivers."
            : "Confirm any participation fees with the host."}
        </p>
      )}
    </header>
  );
}

export function DetailContents() {
  return (
    <nav className={styles.contents} aria-label="On this listing">
      <a href="#requirements">Eligibility</a>
      <a href="#materials">How to apply</a>
      <a href="#source">Source</a>
    </nav>
  );
}

export function DetailSection({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={styles.section}>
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

export function BeforeApplying({
  opportunity,
}: {
  opportunity: Pick<
    Requirements,
    "eligibilityRequirements" | "acceptedGradeLevels"
  >;
}) {
  if (opportunity.acceptedGradeLevels.length) return null;
  const guidance = opportunity.eligibilityRequirements?.trim();
  if (!guidance)
    return (
      <p className={styles.eligibilityNote}>
        Confirm grade eligibility with the host before applying.
      </p>
    );
  if (guidance.length > 220)
    return (
      <details className={styles.eligibilityNote}>
        <summary>Check eligibility before applying</summary>
        <p>{guidance}</p>
      </details>
    );
  return (
    <p className={styles.eligibilityNote}>
      <strong>Before you apply</strong>
      {guidance}
    </p>
  );
}

export function PublishedRequirements({
  opportunity,
}: {
  opportunity: Requirements;
}) {
  const required = (value: boolean | null) =>
    value == null ? null : value ? "Required" : "Not required";
  return (
    <DetailSection id="requirements" title="Eligibility requirements">
      {opportunity.eligibilityRequirements ? (
        <p>{opportunity.eligibilityRequirements}</p>
      ) : null}
      <DetailFacts
        facts={[
          [
            "Accepted levels",
            opportunity.acceptedGradeLevels
              .map(formatGradeLevelCode)
              .join(", ") ||
              (opportunity.eligibilityRequirements?.trim()
                ? null
                : "Confirm with the host"),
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

// Preserve all published text. Some hosts repeat the full opening summary
// verbatim at the start of the longer description.
export function OpportunityDescription({
  opportunity,
}: {
  opportunity: Pick<PublicOpportunity, "shortDescription" | "description">;
}) {
  const summary = opportunity.shortDescription?.trim();
  const full = opportunity.description?.trim();
  if (!full || full === summary) return null;
  const description =
    summary &&
    /[.!?]$/.test(summary) &&
    full.startsWith(summary) &&
    /^\s/.test(full.slice(summary.length))
      ? full.slice(summary.length).trimStart()
      : full;
  return (
    <DetailSection title="About this opportunity">
      <p>{description}</p>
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
  const start = formatOpportunityDate(opportunity.startsAt);
  const end = formatOpportunityDate(opportunity.endsAt);
  const sameDay = start && start === end;
  const facts: [string, string | null][] = [
    [sameDay ? "Date" : "Starts", start],
    ["Ends", sameDay ? null : end],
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
  studentEntered = false,
}: {
  studentEntered?: boolean;
  opportunity: Materials;
  opening: OpportunityOpening;
  submissionAllowed: boolean;
}) {
  return (
    <DetailSection id="materials" title="How to apply">
      {opportunity.applicationInstructions ? (
        <p>{opportunity.applicationInstructions}</p>
      ) : null}
      <DetailFacts
        facts={[
          [
            "Applications",
            studentEntered
              ? "Confirm with host"
              : applicationDateLabel(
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
        <>
          <p className={styles.note}>
            Check off what you have ready. This checklist lasts while the page
            is open.
          </p>
          <ul className={styles.checklist}>
            {opportunity.requiredDocuments.map((item, index) => (
              <li key={index}>
                <label>
                  <input type="checkbox" autoComplete="off" />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          No required documents are listed. Check with the host before applying.
        </p>
      )}
    </DetailSection>
  );
}
