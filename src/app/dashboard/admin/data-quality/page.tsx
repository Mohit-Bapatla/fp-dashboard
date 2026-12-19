import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Archive, CheckCircle2 } from "lucide-react";
import Link from "next/link";

import {
  acknowledgeDataQualityIssue,
  archiveExpiredOpportunity,
} from "@/app/dashboard/admin/data-quality/actions";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { getDataQualityBuckets } from "@/lib/data-quality/data-quality";

export default async function AdminDataQualityPage() {
  await assertAdminAccess();

  const buckets = await getDataQualityBuckets();
  const totalIssues = buckets.reduce(
    (total, bucket) => total + bucket.items.length,
    0,
  );
  const activeBuckets = buckets.filter((bucket) => bucket.items.length > 0);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Data quality"
        title="Data Quality Dashboard"
        description="Find incomplete, stale, duplicated, or overdue operational records without running destructive cleanup."
      />

      <StatGroup>
        <StatCard
          helper="Issues still visible after acknowledgements."
          label="Open issues"
          value={totalIssues.toString()}
        />
        <StatCard
          helper="Issue categories currently needing attention."
          label="Active buckets"
          value={activeBuckets.length.toString()}
        />
        <StatCard
          helper="Archive expired opportunities or acknowledge known records."
          label="Safe actions"
          value="2"
        />
      </StatGroup>

      {activeBuckets.length > 0 ? (
        <div className="grid gap-5">
          {activeBuckets.map((bucket) => (
            <section className="workspace-panel" key={bucket.key}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="workspace-title">{bucket.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {bucket.description}
                  </p>
                </div>
                <span className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {bucket.items.length} open
                </span>
              </div>

              <div className="mt-5 divide-y divide-border">
                {bucket.items.map((item) => (
                  <article
                    className="grid gap-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"
                    key={`${item.entityType}-${item.entityId}-${item.issueKey}`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {item.description}
                      </p>
                      <Link
                        className="mt-2 inline-flex text-sm font-medium text-primary hover:underline"
                        href={item.href}
                      >
                        Open related page
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      {item.action === "ARCHIVE_EXPIRED_OPPORTUNITY" ? (
                        <form action={archiveExpiredOpportunity}>
                          <input
                            name="opportunityId"
                            type="hidden"
                            value={item.entityId}
                          />
                          <button className="workspace-secondary" type="submit">
                            <Archive aria-hidden="true" className="h-4 w-4" />
                            Archive
                          </button>
                        </form>
                      ) : null}
                      <form action={acknowledgeDataQualityIssue}>
                        <input
                          name="entityType"
                          type="hidden"
                          value={item.entityType}
                        />
                        <input
                          name="entityId"
                          type="hidden"
                          value={item.entityId}
                        />
                        <input
                          name="issueKey"
                          type="hidden"
                          value={item.issueKey}
                        />
                        <button className="workspace-action" type="submit">
                          <CheckCircle2
                            aria-hidden="true"
                            className="h-4 w-4"
                          />
                          Acknowledge
                        </button>
                      </form>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="rounded-lg border border-dashed border-border bg-background p-8 text-sm leading-6 text-muted-foreground">
          No open data quality issues are currently visible.
        </section>
      )}
    </div>
  );
}
