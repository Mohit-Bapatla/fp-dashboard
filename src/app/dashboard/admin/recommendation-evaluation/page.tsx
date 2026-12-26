import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import { getEmbeddingCoverage } from "@/lib/matching/embedding-refresh";

function getRate(numerator: number, denominator: number) {
  if (denominator === 0) {
    return "unavailable without impressions";
  }

  return `${Math.round((numerator / denominator) * 100)}%`;
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function AdminRecommendationEvaluationPage() {
  await assertAdminAccess();

  const [
    impressions,
    clicks,
    applications,
    searchEvents,
    scoreAverage,
    scoreEvents,
    applicationEvents,
    embeddingCoverage,
    eventsBySource,
  ] = await Promise.all([
    prisma.recommendationEvent.count({
      where: {
        eventType: "IMPRESSION",
      },
    }),
    prisma.recommendationEvent.count({
      where: {
        eventType: "CLICK",
      },
    }),
    prisma.recommendationEvent.count({
      where: {
        eventType: "APPLICATION",
      },
    }),
    prisma.recommendationEvent.count({
      where: {
        eventType: "SEARCH_RESULTS",
      },
    }),
    prisma.recommendationEvent.aggregate({
      where: {
        matchScore: {
          not: null,
        },
      },
      _avg: {
        matchScore: true,
      },
    }),
    prisma.recommendationEvent.findMany({
      where: {
        matchScore: {
          not: null,
        },
      },
      select: {
        matchScore: true,
      },
    }),
    prisma.recommendationEvent.findMany({
      where: {
        eventType: "APPLICATION",
      },
      select: {
        application: {
          select: {
            status: true,
          },
        },
        matchScore: true,
      },
    }),
    getEmbeddingCoverage(),
    prisma.recommendationEvent.groupBy({
      by: ["source"],
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          source: "desc",
        },
      },
      take: 8,
    }),
  ]);
  const averageScore =
    scoreAverage._avg.matchScore === null
      ? "No scores"
      : `${Math.round(scoreAverage._avg.matchScore)}%`;
  const scoreBuckets = [
    {
      label: "80-100",
      value: scoreEvents.filter((event) => (event.matchScore ?? 0) >= 80)
        .length,
    },
    {
      label: "60-79",
      value: scoreEvents.filter(
        (event) =>
          (event.matchScore ?? 0) >= 60 && (event.matchScore ?? 0) < 80,
      ).length,
    },
    {
      label: "0-59",
      value: scoreEvents.filter((event) => (event.matchScore ?? 0) < 60).length,
    },
  ];
  const applicationStatusCounts = applicationEvents.reduce((counts, event) => {
    const status = event.application?.status ?? "UNKNOWN";

    counts.set(status, (counts.get(status) ?? 0) + 1);

    return counts;
  }, new Map<string, number>());

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Recommendation evaluation"
        title="Match and Recommendation Quality"
        description="Review recommendation views, clicks and applications alongside match scores and search activity."
      />

      <StatGroup>
        <StatCard
          helper="Recommendation cards shown on student dashboard."
          label="Impressions"
          value={impressions.toString()}
        />
        <StatCard
          helper={`Click-through rate ${getRate(clicks, impressions)}.`}
          label="Clicks"
          value={clicks.toString()}
        />
        <StatCard
          helper={`Applications per impression ${getRate(applications, impressions)}.`}
          label="Applications"
          value={applications.toString()}
        />
        <StatCard
          helper={`${searchEvents} search-result events tracked.`}
          label="Average match score"
          value={averageScore}
        />
        <StatCard
          helper={
            embeddingCoverage.total
              ? `${embeddingCoverage.missing} missing and ${embeddingCoverage.stale} stale embedding records.`
              : "No eligible records to check."
          }
          label="Embedding coverage"
          value={
            embeddingCoverage.total
              ? `${embeddingCoverage.upToDate}/${embeddingCoverage.total}`
              : "No data"
          }
        />
      </StatGroup>

      <section className="grid gap-4 xl:grid-cols-3">
        <BreakdownCard
          items={scoreEvents.length ? scoreBuckets : []}
          title="Score distribution"
        />
        <BreakdownCard
          items={Array.from(applicationStatusCounts.entries()).map(
            ([label, value]) => ({
              label: formatEnumLabel(label),
              value,
            }),
          )}
          title="Application event statuses"
        />
        <BreakdownCard
          items={eventsBySource.map((event) => ({
            label: formatEnumLabel(event.source),
            value: event._count._all,
          }))}
          title="Events by source"
        />
      </section>
    </div>
  );
}

function BreakdownCard({
  items,
  title,
}: {
  items: Array<{
    label: string;
    value: number;
  }>;
  title: string;
}) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  return (
    <article className="workspace-panel">
      <h2 className="workspace-title">{title}</h2>
      {items.length > 0 ? (
        <div className="mt-5 space-y-4">
          {items.map((item, index) => (
            <div key={`${item.label}-${index}`}>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-foreground">
                  {item.label}
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {item.value}
                </p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${Math.round((item.value / maxValue) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm leading-6 text-muted-foreground">
          No events yet.
        </p>
      )}
    </article>
  );
}
