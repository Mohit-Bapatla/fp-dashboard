import "server-only";
import { prisma } from "@/lib/db/prisma";

type EventSummary = {
  impressions: number;
  clicks: number;
  applications: number;
  searchEvents: number;
  scoreAverage: number | null;
  high: number;
  medium: number;
  low: number;
};

// Count recommendation *events*. A missing/deleted application still belongs
// to the historical UNKNOWN bucket. This is distinct from submitted volume.
export async function getRecommendationReport() {
  const [[summary], applicationStatusCounts, eventsBySource] =
    await Promise.all([
      prisma.$queryRaw<EventSummary[]>`
      SELECT count(*) FILTER (WHERE "eventType" = 'IMPRESSION')::int AS impressions,
        count(*) FILTER (WHERE "eventType" = 'CLICK')::int AS clicks,
        count(*) FILTER (WHERE "eventType" = 'APPLICATION')::int AS applications,
        count(*) FILTER (WHERE "eventType" = 'SEARCH_RESULTS')::int AS "searchEvents",
        avg("matchScore")::float8 AS "scoreAverage",
        count(*) FILTER (WHERE "matchScore" >= 80)::int AS high,
        count(*) FILTER (WHERE "matchScore" >= 60 AND "matchScore" < 80)::int AS medium,
        count(*) FILTER (WHERE "matchScore" < 60)::int AS low
      FROM "RecommendationEvent"`,
      prisma.$queryRaw<{ label: string; value: number }[]>`
      SELECT coalesce(a.status::text, 'UNKNOWN') AS label, count(*)::int AS value
      FROM "RecommendationEvent" e
      LEFT JOIN "Application" a ON a.id = e."applicationId"
      WHERE e."eventType" = 'APPLICATION'
      GROUP BY 1 ORDER BY 2 DESC, 1`,
      prisma.recommendationEvent.groupBy({
        by: ["source"],
        _count: { _all: true },
        orderBy: [{ _count: { source: "desc" } }, { source: "asc" }],
        take: 8,
      }),
    ]);
  return {
    ...summary,
    applicationStatusCounts,
    eventsBySource,
    scoreBuckets: [
      { label: "80-100", value: summary.high },
      { label: "60-79", value: summary.medium },
      { label: "0-59", value: summary.low },
    ],
  };
}
