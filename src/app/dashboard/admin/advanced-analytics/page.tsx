import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { BarChart3, ClipboardCheck, GraduationCap, Users } from "lucide-react";
import Link from "next/link";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import {
  analyticsRanges,
  getAdvancedAnalytics,
  getAnalyticsRange,
  type CountMetric,
  type FunnelMetric,
} from "@/lib/analytics/advanced-analytics";

type AdminAdvancedAnalyticsPageProps = {
  searchParams: Promise<{
    range?: string;
  }>;
};

function formatRange(range: string) {
  if (range === "7d") {
    return "Last 7 days";
  }

  if (range === "30d") {
    return "Last 30 days";
  }

  return "All time";
}

export default async function AdminAdvancedAnalyticsPage({
  searchParams,
}: AdminAdvancedAnalyticsPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const range = getAnalyticsRange(params.range);
  const analytics = await getAdvancedAnalytics(range);
  const totalApplications =
    analytics.applicationFunnel.find((item) => item.label === "Submitted")
      ?.value ?? 0;
  const totalPlacementRequests =
    analytics.placementFunnel.find((item) => item.label === "Requests created")
      ?.value ?? 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Advanced analytics"
        title="Platform Funnel Analytics"
        description="Measure student readiness, application review, placement operations, partner applicant volume, and staff task completion."
      />

      <nav aria-label="Reporting period" className="flex flex-wrap gap-2">
        {analyticsRanges.map((option) => (
          <Link
            prefetch={false}
            className={
              option === range ? "workspace-action" : "workspace-secondary"
            }
            href={`/dashboard/admin/advanced-analytics?range=${option}`}
            key={option}
            aria-current={option === range ? "page" : undefined}
          >
            {formatRange(option)}
          </Link>
        ))}
      </nav>

      <StatGroup>
        <StatCard
          helper={formatRange(range)}
          label="Applications submitted"
          value={totalApplications.toString()}
        />
        <StatCard
          helper={formatRange(range)}
          label="Placement requests"
          value={totalPlacementRequests.toString()}
        />
        <StatCard
          helper="Days with completed staff tasks."
          label="Task activity days"
          value={analytics.staffTaskCompletion.length.toString()}
        />
      </StatGroup>

      <section className="grid gap-4 xl:grid-cols-2">
        <FunnelCard
          icon={GraduationCap}
          items={analytics.studentFunnel}
          title="Student readiness"
          basis="Accounts and profiles use their own creation dates. A new profile can belong to an older account."
        />
        <FunnelCard
          icon={ClipboardCheck}
          items={analytics.applicationFunnel}
          title="Application review"
          basis="Each rate uses applications submitted in this period."
        />
        <FunnelCard
          icon={Users}
          items={analytics.placementFunnel}
          title="Placement operations"
          basis="Assignments and outreach use the last request update. They can include older requests and exceed new requests."
        />
        <CountCard
          empty="Applicant counts will appear after students apply."
          items={analytics.opportunityApplicantCounts}
          title="Partner opportunity applicant counts"
        />
      </section>

      <CountCard
        empty="Completed staff tasks will appear here after tasks are completed."
        items={analytics.staffTaskCompletion}
        title="Staff tasks completed over time"
      />
    </div>
  );
}

function FunnelCard({
  basis,
  icon: Icon,
  items,
  title,
}: {
  basis: string;
  icon: typeof BarChart3;
  items: FunnelMetric[];
  title: string;
}) {
  return (
    <article className="workspace-panel">
      <div className="flex items-center justify-between gap-4">
        <h2 className="workspace-title">{title}</h2>
        <Icon aria-hidden="true" className="h-5 w-5 text-primary" />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{basis}</p>
      {items.some((item) => item.value > 0 || item.total > 0) ? (
        <div className="mt-5 space-y-4">
          {items.map((item) => (
            <div key={item.label}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-sm font-medium text-foreground">
                  {item.label}
                </p>
                <p className="text-sm font-semibold tabular-nums text-foreground">
                  {item.total ? (
                    <>
                      {item.value} / {item.total}{" "}
                      <span className="text-muted-foreground">
                        ({item.rate}%)
                      </span>
                    </>
                  ) : (
                    <>
                      {item.value}{" "}
                      <span className="text-muted-foreground">
                        (no baseline)
                      </span>
                    </>
                  )}
                </p>
              </div>
              {item.total > 0 && item.rate <= 100 && (
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${item.rate}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted-foreground">
          No activity recorded for this period.
        </p>
      )}
    </article>
  );
}

function CountCard({
  empty,
  items,
  title,
}: {
  empty: string;
  items: CountMetric[];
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
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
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
        <p className="mt-5 text-sm leading-6 text-muted-foreground">{empty}</p>
      )}
    </article>
  );
}
