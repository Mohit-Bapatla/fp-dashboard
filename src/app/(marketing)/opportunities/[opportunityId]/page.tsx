import {
  ComparisonProvider,
  ComparisonSlot,
  CompareButton,
} from "@/components/opportunities/compare";
import { CopyLink } from "@/components/opportunities/share-tools";
import { JsonLd } from "@/components/marketing/json-ld";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DashboardEntryButton } from "@/components/marketing/dashboard-entry-button";
import { textLinkClass } from "@/components/marketing/page-shell";
import { EligibilityBadge } from "@/components/opportunities/eligibility-badge";
import {
  ApplicationMaterials,
  BeforeApplying,
  DetailBackLink,
  DetailContents,
  OpportunityDescription,
  OpportunityHeading,
  OpportunitySchedule,
  PublishedRequirements,
} from "@/components/opportunities/opportunity-detail";
import {
  comparisonItem,
  getApplicationMethodLabel,
  getPublicApplicationMethod,
  ListingSave,
  PublicOpportunityCard,
} from "@/components/opportunities/public-opportunity-card";
import {
  formatOpportunityDate,
  formatOpportunityEnum,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import directory from "@/components/opportunities/directory.module.css";
import styles from "@/components/opportunities/opportunity-detail.module.css";
import { getMarketingViewer } from "@/lib/auth/marketing-viewer";
import {
  evaluateOpportunityEligibility,
  type EligibilityResult,
} from "@/lib/matching/opportunity-eligibility";
import { isOpportunitySubmittable } from "@/lib/opportunities/student-visibility";
import { getPublicOpportunityRelationshipLabel } from "@/lib/opportunities/public-relationship";
import { getDirectoryViewer } from "@/lib/public/directory-viewer";
import {
  getPublicOpportunities,
  getPublicOpportunity,
  type PublicOpportunity,
} from "@/lib/public/opportunities";
import { createPublicMetadata } from "@/lib/public-metadata";
import { siteConfig } from "@/lib/site-config";
import {
  directoryBackLink,
  directoryHref,
  directoryReturnParams,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";

export const dynamic = "force-dynamic";

type PublicOpportunityPageProps = {
  params: Promise<{ opportunityId: string }>;
  searchParams: Promise<DirectorySearchParams>;
};

const getOpportunity = cache(getPublicOpportunity);

function metadataDescription(opportunity: PublicOpportunity) {
  const description =
    opportunity.shortDescription ||
    opportunity.description ||
    `Review this verified ${formatOpportunityEnum(opportunity.type).toLowerCase()} opportunity from ${opportunity.organization.name}.`;
  const location = opportunity.location?.trim();
  const date = opportunity.deadline?.toISOString().slice(0, 10);
  const prefix = [
    location && !description.includes(location) ? location : null,
    date ? "Deadline " + date : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const summary = description.replace(/\s+/g, " ").trim();
  const text = [prefix, summary].filter(Boolean).join(". ");
  if (text.length <= 160) return text;
  const lead = text
    .slice(0, 159)
    .replace(/\s+\S*$/, "")
    .trimEnd();
  const sentence = lead.lastIndexOf(". ");
  return sentence >= 100
    ? lead.slice(0, sentence + 1)
    : lead.replace(/[,;:]$/, "") + "…";
}

export async function generateMetadata({
  params,
}: PublicOpportunityPageProps): Promise<Metadata> {
  const { opportunityId } = await params;
  const opportunity = await getOpportunity(opportunityId);

  if (!opportunity) {
    return {
      ...createPublicMetadata({
        description: "This Future Physicians opportunity could not be found.",
        path: `/opportunities/${opportunityId}`,
        title: "Opportunity not found",
      }),
      robots: { follow: false, index: false },
    };
  }

  const canonicalPath = `/opportunities/${opportunity.id}` as const;
  const description = metadataDescription(opportunity);
  return createPublicMetadata({
    description,
    path: canonicalPath,
    title: opportunity.title
      .toLowerCase()
      .includes(opportunity.organization.name.toLowerCase())
      ? opportunity.title
      : opportunity.title + " at " + opportunity.organization.name,
  });
}

export default async function PublicOpportunityPage({
  params,
  searchParams,
}: PublicOpportunityPageProps) {
  const { opportunityId } = await params;
  const viewerPromise = getMarketingViewer();
  const [opportunity, viewer, student, query] = await Promise.all([
    getOpportunity(opportunityId),
    viewerPromise,
    viewerPromise.then(getDirectoryViewer),
    searchParams,
  ]);
  if (!opportunity) notFound();

  const related = await getPublicOpportunities({
    limit: 4,
    type: opportunity.type,
  });
  const profile = student?.profile;
  const now = new Date();
  const eligibilityFor = (item: PublicOpportunity) =>
    profile
      ? evaluateOpportunityEligibility({
          opportunity: item,
          student: profile,
          now,
        })
      : null;
  const eligibility = eligibilityFor(opportunity);
  const rank = { STRONG_MATCH: 0, POSSIBLE_MATCH: 1, NOT_ELIGIBLE: 2 } as const;
  const similar = related
    .filter(({ id }) => id !== opportunity.id)
    .map((item) => ({ item, eligibility: eligibilityFor(item) }))
    .sort(
      (a, b) =>
        rank[a.eligibility?.category ?? "POSSIBLE_MATCH"] -
        rank[b.eligibility?.category ?? "POSSIBLE_MATCH"],
    )
    .slice(0, 3);
  const submissionAllowed = isOpportunitySubmittable(opportunity, now);
  const opening = getOpportunityOpening(opportunity, now);
  const method = getPublicApplicationMethod(opportunity);
  const paramsToKeep = directoryReturnParams(query);
  const studentPath = `/dashboard/student/opportunities/${opportunity.id}`;
  const detailPath = directoryHref(studentPath, paramsToKeep);
  const destination = submissionAllowed
    ? directoryHref(studentPath + "/apply", paramsToKeep)
    : detailPath;
  const externalTracking =
    method === "EXTERNAL_PORTAL" &&
    submissionAllowed &&
    !!opportunity.officialApplicationUrl;
  const applyAction = !submissionAllowed
    ? "Start preparing"
    : method === "EXTERNAL_PORTAL"
      ? "Continue to application"
      : method === "FP_REFERRAL"
        ? "Request an introduction"
        : "Apply through FP";
  const back = directoryBackLink("public", query, opportunity.id);

  return (
    <ComparisonProvider
      key={opportunity.id}
      visibleIds={[opportunity.id, ...similar.map(({ item }) => item.id)]}
      related
    >
      <article className={`fp-studio ${styles.detail}`}>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: opportunity.title,
            url:
              siteConfig.url +
              "/opportunities/" +
              encodeURIComponent(opportunity.id),
            description: metadataDescription(opportunity),
            isPartOf: { "@id": siteConfig.url + "/#website" },
            about: {
              "@type": "Organization",
              name: opportunity.organization.name,
            },
            citation: opportunity.officialSourceUrl ?? undefined,
          }}
        />
        <div className={styles.overview}>
          <div className={directory.container}>
            <div className={styles.backRow}>
              <DetailBackLink back={back} />
              <div className={styles.utilities}>
                {similar.length > 0 && (
                  <CompareButton
                    item={comparisonItem(
                      opportunity,
                      now,
                      directoryHref(
                        `/opportunities/${opportunity.id}`,
                        paramsToKeep,
                      ),
                    )}
                  />
                )}
                <CopyLink path={"/opportunities/" + opportunity.id} />
                <Link
                  className="py-3 font-bold text-primary underline underline-offset-4"
                  href={"/share?items=" + encodeURIComponent(opportunity.id)}
                  prefetch={false}
                >
                  Start a collection
                </Link>
              </div>
            </div>
            <ComparisonSlot id={opportunity.id} />
            <div className={`${styles.columns} ${styles.lead}`}>
              <OpportunityHeading
                opportunity={opportunity}
                opening={opening}
                submissionAllowed={submissionAllowed}
                organizationName={opportunity.organization.name}
                summary={opportunity.shortDescription}
              >
                {eligibility ? (
                  <EligibilityBadge category={eligibility.category} />
                ) : null}
              </OpportunityHeading>
              <aside
                className={`${styles.panel} ${styles.apply}`}
                id="apply"
                aria-labelledby="application-path"
              >
                <p className={styles.actionLabel}>How to apply</p>
                <h2 id="application-path">
                  {getApplicationMethodLabel(opportunity)}
                </h2>
                <p>
                  {!submissionAllowed
                    ? opening
                      ? `${opening.message} Save this listing and prepare your materials now.`
                      : "Applications are unavailable. Check with the host for updates."
                    : method === "EXTERNAL_PORTAL"
                      ? "Apply directly on the host’s website. You can use FP to track your application and deadlines."
                      : method === "FP_REFERRAL"
                        ? "Request an introduction from Future Physicians and follow the next steps in your dashboard."
                        : "Prepare your materials and submit your application through Future Physicians."}
                </p>
                {submissionAllowed && (
                  <BeforeApplying opportunity={opportunity} />
                )}
                {submissionAllowed &&
                  method === "EXTERNAL_PORTAL" &&
                  opportunity.officialApplicationUrl && (
                    <a
                      className={`fp-button ${styles.external}`}
                      href={opportunity.officialApplicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-discover="application-click"
                      data-opportunity-id={opportunity.id}
                    >
                      Official application{" "}
                      <ArrowUpRight size={16} aria-hidden />
                    </a>
                  )}
                <div
                  data-tracking={
                    (externalTracking && !viewer.userId) || undefined
                  }
                  className={styles.actions}
                >
                  {viewer.role === "STUDENT" ? (
                    <>
                      <Link
                        className="fp-button"
                        href={destination}
                        prefetch={false}
                      >
                        {applyAction}
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                      <ListingSave
                        params={paramsToKeep}
                        opportunity={opportunity}
                        viewerRole={viewer.role}
                        saved={
                          student?.canSave
                            ? student.saved.has(opportunity.id)
                            : undefined
                        }
                      />
                    </>
                  ) : viewer.userId ? (
                    <DashboardEntryButton />
                  ) : (
                    <>
                      <Link
                        className="fp-button"
                        href={`/sign-up?redirect_url=${encodeURIComponent(destination)}`}
                        prefetch={false}
                      >
                        Create free profile
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                      <Link
                        className="fp-button fp-button-secondary"
                        href={`/sign-in?redirect_url=${encodeURIComponent(destination)}`}
                        prefetch={false}
                      >
                        {externalTracking
                          ? "Sign in to track"
                          : "Sign in to continue"}
                      </Link>
                    </>
                  )}
                </div>
                <p className={styles.small}>
                  The host sets eligibility requirements and makes the final
                  selection.
                </p>
              </aside>
            </div>
          </div>
        </div>
        <div className={directory.container}>
          <DetailContents />
          <div className={`${styles.columns} ${styles.article}`}>
            <div>
              <OpportunityDescription opportunity={opportunity} />
              <PublishedRequirements opportunity={opportunity} />
              <OpportunitySchedule opportunity={opportunity} />
              <ApplicationMaterials
                opportunity={opportunity}
                opening={opening}
                submissionAllowed={submissionAllowed}
              />
            </div>
            <aside aria-label="Eligibility and source">
              <EligibilityPanel
                eligibility={eligibility}
                isStudent={viewer.role === "STUDENT"}
                detailPath={detailPath}
              />
              <SourcePanel opportunity={opportunity} />
            </aside>
          </div>
          {similar.length ? (
            <section
              className={styles.related}
              aria-labelledby="related-heading"
            >
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-5">
                <h2 id="related-heading">Related opportunities</h2>
                <Link className={textLinkClass} href="/opportunities">
                  View the full directory{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <div className={styles.relatedGrid}>
                {similar.map(({ item, eligibility }) => (
                  <PublicOpportunityCard
                    compare
                    key={item.id}
                    now={now}
                    opportunity={item}
                    eligibility={eligibility}
                    viewerRole={viewer.role}
                    saved={
                      student?.canSave ? student.saved.has(item.id) : undefined
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </article>
    </ComparisonProvider>
  );
}

function EligibilityPanel({
  eligibility,
  isStudent,
  detailPath,
}: {
  eligibility: EligibilityResult | null;
  isStudent: boolean;
  detailPath: string;
}) {
  const concerns = eligibility
    ? [
        ...eligibility.blockingReasons,
        ...eligibility.concerns,
        ...eligibility.unknowns,
      ]
    : [];
  return (
    <section className={`${styles.panel} ${styles.sage}`}>
      <h2>
        {eligibility ? "Your eligibility check" : "Is this a fit for you?"}
      </h2>
      {eligibility ? (
        <>
          <EligibilityBadge category={eligibility.category} />
          {eligibility.confirmedMatches.length ? (
            <ul className="mt-4">
              {eligibility.confirmedMatches.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {concerns.length ? (
            <>
              <h3 className="mt-4">Review before applying</h3>
              <ul className="mt-2">
                {concerns.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
          <p className={styles.small}>
            This comparison uses your profile and the published requirements. It
            does not guarantee eligibility, an interview or acceptance.
          </p>
        </>
      ) : (
        <>
          <p>
            Compare your education, age, location and interests with the
            published requirements using a free student profile.
          </p>
          <div className={styles.actions}>
            {isStudent ? (
              <Link
                className="fp-button fp-button-secondary"
                prefetch={false}
                href={`/dashboard/student/onboarding?returnTo=${encodeURIComponent(detailPath)}`}
              >
                Complete student profile
              </Link>
            ) : (
              <DashboardEntryButton returnTo={detailPath} variant="secondary" />
            )}
          </div>
        </>
      )}
    </section>
  );
}

function SourcePanel({ opportunity }: { opportunity: PublicOpportunity }) {
  const source =
    opportunity.officialSourceUrl || opportunity.organization.website;
  const relationship = getPublicOpportunityRelationshipLabel({
    organizationStatus: opportunity.organization.status,
    relationshipType: opportunity.relationshipType,
  });
  return (
    <section id="source" className={styles.panel}>
      <h2>Source and verification</h2>
      <p className="mb-3 flex items-center gap-2 font-bold text-primary">
        <ShieldCheck size={17} aria-hidden="true" />
        {opportunity.lastVerifiedAt
          ? `Reviewed ${formatOpportunityDate(opportunity.lastVerifiedAt)}`
          : "Verified by Future Physicians"}
      </p>
      <p>
        {relationship}. Check dates, availability and application requirements
        with the host before applying.
      </p>
      {source ? (
        <a
          className="fp-button fp-button-secondary mt-4 w-full"
          href={source}
          rel="noopener noreferrer"
          target="_blank"
        >
          {opportunity.officialSourceUrl
            ? "View official source"
            : "Visit organization website"}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ) : null}
      {opportunity.organization.website &&
      opportunity.organization.website !== source ? (
        <a
          className={`${textLinkClass} mt-2 min-h-11`}
          href={opportunity.organization.website}
          rel="noopener noreferrer"
          target="_blank"
        >
          Visit organization website{" "}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ) : null}
      <p className={styles.small}>
        Listing an opportunity does not imply an FP partnership or endorsement.
        Future Physicians does not control third-party selection, placements or
        pay. The host handles external applications.
      </p>
      <a
        className={`${textLinkClass} mt-3 min-h-11`}
        href={`mailto:${siteConfig.emails.support}?subject=${encodeURIComponent(`Opportunity correction: ${opportunity.title} (${opportunity.id})`)}`}
      >
        Report incorrect listing information
      </a>
    </section>
  );
}
