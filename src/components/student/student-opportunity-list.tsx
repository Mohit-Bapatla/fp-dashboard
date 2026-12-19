import Link from "next/link";
import { Bookmark, Layers, Plus, ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { PublicOpportunityCard } from "@/components/opportunities/public-opportunity-card";
import { formatOpportunityDate } from "@/components/opportunities/opportunity-presentation";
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
    <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
      <div>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
          Browse opportunities
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {publishedCount} published{" "}
          {publishedCount === 1 ? "listing" : "listings"} · {savedCount} saved
        </p>
      </div>
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <Link
          href="/dashboard/student/discover"
          prefetch={false}
          className="workspace-secondary"
        >
          <Layers size={16} aria-hidden="true" />
          Discover
        </Link>
        <Link
          href="/dashboard/student/saved"
          prefetch={false}
          className="workspace-secondary"
        >
          <Bookmark size={16} aria-hidden="true" />
          Saved
        </Link>
        <Link
          href="/dashboard/student/opportunities/add-external"
          prefetch={false}
          className="workspace-action col-span-2"
        >
          <Plus size={16} aria-hidden="true" />
          Add external application
        </Link>
      </div>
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
  params,
}: {
  listings: StudentListing[];
  params: URLSearchParams;
}) {
  return (
    <div className={styles.cards}>
      {listings.map(
        ({ opportunity, eligibility, match, saved, vectorSimilarity }) => (
          <PublicOpportunityCard
            key={opportunity.id}
            opportunity={opportunity}
            eligibility={saved === undefined ? null : eligibility}
            params={params}
            scope="student"
            saved={saved}
            viewerRole="STUDENT"
          >
            <details className="group text-sm">
              <summary className="flex min-h-11 list-none items-center justify-between gap-2 font-bold text-primary [&::-webkit-details-marker]:hidden">
                {saved === undefined
                  ? "Eligibility and dates"
                  : "Why this may fit"}
                <ChevronDown
                  aria-hidden="true"
                  size={16}
                  className="transition group-open:rotate-180"
                />
              </summary>
              <div className="space-y-3 rounded-xl bg-muted/60 p-4 text-sm leading-relaxed">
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
                      measures profile fit, not acceptance odds.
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
                  {opportunity.opensAt
                    ? `Applications open ${formatOpportunityDate(opportunity.opensAt)}. `
                    : ""}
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
