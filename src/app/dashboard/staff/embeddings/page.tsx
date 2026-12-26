import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { EmbeddingRefreshPanel } from "@/components/staff/embedding-refresh-panel";
import { getEmbeddingCoverage } from "@/lib/matching/embedding-refresh";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

export default async function StaffEmbeddingsPage() {
  await assertPlacementQueueAccess();

  const coverage = await getEmbeddingCoverage();

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Semantic matching"
        title="Embedding Refresh"
        description="Refresh server-side embeddings for opportunity, student/resume, and partner similarity. Raw vectors stay hidden and deterministic matching remains the fallback."
      />

      <StatGroup>
        <StatCard
          helper="Supported records eligible for embeddings."
          label="Eligible"
          value={coverage.total.toLocaleString("en-US")}
        />
        <StatCard
          helper="Records without an embedding yet."
          label="Missing"
          value={coverage.missing.toLocaleString("en-US")}
        />
        <StatCard
          helper="Records whose content changed since the last embedding."
          label="Stale"
          value={coverage.stale.toLocaleString("en-US")}
        />
        <StatCard
          helper="Records with current embedding content hashes."
          label="Up to date"
          value={coverage.upToDate.toLocaleString("en-US")}
        />
      </StatGroup>

      {coverage.noContent ? (
        <p className="text-sm text-muted-foreground">
          {coverage.noContent.toLocaleString("en-US")} records have no matching
          text yet. Add source information before refreshing them.
        </p>
      ) : null}
      <EmbeddingRefreshPanel />
    </div>
  );
}
