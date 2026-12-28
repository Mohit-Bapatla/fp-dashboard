import Link from "next/link";
import { Layers, Plus, ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { SaveHeart } from "@/components/opportunities/save-heart";
import student from "@/components/opportunities/student-browser.module.css";
import { PublicOpportunityCard } from "@/components/opportunities/public-opportunity-card";
import {
  formatOpportunityDate,
  getOpportunityOpening,
} from "@/components/opportunities/opportunity-presentation";
import { OpportunityRelationshipBadge } from "@/components/opportunities/opportunity-relationship-badge";
import styles from "@/components/opportunities/directory.module.css";
import type { EligibilityResult } from "@/lib/matching/opportunity-eligibility";
import type { MatchScoreResult } from "@/lib/matching/match-score";

export function StudentDirectoryHeader({
  publishedCount,
  savedCount,
}: {
  publishedCount: number;
  savedCount: number;
}) {
  return (
    <header className={`fp-studio ${student.mast}`}>
      <div>
        <h1>
          Browse <em>opportunities</em>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {publishedCount} published{" "}
          {publishedCount === 1 ? "listing" : "listings"}
        </p>
      </div>
      <nav aria-label="Student opportunity tools">
        <Link
          href="/dashboard/student/discover"
          prefetch={false}
          className={student.link}
        >
          <Layers size={16} aria-hidden="true" />
          Discover
        </Link>
        <Link
          href="/dashboard/student/saved"
          prefetch={false}
          className={student.link}
        >
          <SaveHeart size={19} filled={savedCount > 0} />
          Saved ({savedCount})
        </Link>
        <Link
          href="/dashboard/student/opportunities/add-external"
          prefetch={false}
          className={student.add}
        >
          <Plus size={16} aria-hidden="true" />
          Add external application
        </Link>
      </nav>
    </header>
  );
}

type StudentListing = {
  opportunity: ComponentProps<typeof PublicOpportunityCard>["opportunity"] & {
    eligibilityRequirements: string | null;
    capacity: number | null;
    publishedAt: Date | null;
    createdAt: Date;
  };
  vectorSimilarity: number;
  match: MatchScoreResult;
  eligibility: EligibilityResult;
  saved?: boolean;
};

export function StudentOpportunityList({
  listings,
  now,
  params,
}: {
  listings: StudentListing[];
  now: Date;
  params: URLSearchParams;
}) {
  return (
    <div className={styles.cards}>
      {listings.map(
        ({ opportunity, eligibility, match, saved, vectorSimilarity }) => (
          <PublicOpportunityCard
            compare
            key={opportunity.id}
            now={now}
            opportunity={opportunity}
            eligibility={saved === undefined ? null : eligibility}
            params={params}
            scope="student"
            saved={saved}
            viewerRole="STUDENT"
          >
            <details className={`group ${student.reasons}`}>
              <summary className="flex min-h-11 list-none items-center justify-between gap-2 font-bold text-primary [&::-webkit-details-marker]:hidden">
                {saved === undefined
                  ? "Eligibility and dates"
                  : eligibility.category === "STRONG_MATCH"
                    ? "Why this may fit"
                    : "Check eligibility"}
                <ChevronDown
                  aria-hidden="true"
                  size={16}
                  className="transition group-open:rotate-180"
                />
              </summary>
              <div className={student.explanation}>
                <OpportunityRelationshipBadge
                  relationshipType={opportunity.relationshipType}
                />
                {opportunity.eligibilityRequirements ? (
                  <p>{opportunity.eligibilityRequirements}</p>
                ) : null}
                {saved !== undefined ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Ranking score {match.score}
                      {vectorSimilarity > 0 ? " · Semantic boost" : ""}. This
                      reflects profile fit. The host decides admission.
                    </p>
                    <Reasons
                      title="Matches"
                      reasons={[
                        ...eligibility.confirmedMatches,
                        ...match.reasons,
                      ]}
                    />
                    <Reasons
                      title="Check before applying"
                      reasons={[
                        ...eligibility.blockingReasons,
                        ...eligibility.concerns,
                        ...eligibility.unknowns,
                        ...match.gaps,
                      ]}
                    />
                  </>
                ) : null}
                <p className="border-t border-border pt-2 text-xs leading-relaxed text-muted-foreground">
                  {getOpportunityOpening(opportunity, now)?.message}{" "}
                  {opportunity.capacity != null
                    ? `Capacity for ${opportunity.capacity} students. `
                    : ""}
                  Published{" "}
                  {formatOpportunityDate(
                    opportunity.publishedAt ?? opportunity.createdAt,
                  )}
                  .
                </p>
              </div>
            </details>
          </PublicOpportunityCard>
        ),
      )}
    </div>
  );
}

function Reasons({ title, reasons }: { title: string; reasons: string[] }) {
  if (!reasons.length) return null;
  return (
    <div>
      <h4 className="font-bold">{title}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
        {Array.from(new Set(reasons)).map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
