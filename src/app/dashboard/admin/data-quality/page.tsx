import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { Archive, CheckCircle2 } from "lucide-react";
import Link from "next/link";

import {
  acknowledgeDataQualityIssue,
  archiveExpiredOpportunity,
} from "@/app/dashboard/admin/data-quality/actions";
import { SubmitAction } from "@/components/dashboard/submit-action";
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
  const archivableCount = activeBuckets.reduce(
    (total, bucket) =>
      total +
      bucket.items.filter(
        (item) => item.action === "ARCHIVE_EXPIRED_OPPORTUNITY",
      ).length,
    0,
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Data quality"
        title="Data Quality Dashboard"
        description="Review incomplete, outdated or duplicate records. Archive expired listings or acknowledge a known issue."
      />

      <StatGroup>
        <StatCard
          helper="Issues still visible after acknowledgements."
          label="Open issues"
          value={totalIssues.toString()}
        />
        <StatCard
          helper="Categories with open issues."
          label="Issue categories"
          value={activeBuckets.length.toString()}
        />
        <StatCard
          helper="Published listings available to archive."
          label="Expired listings"
          value={archivableCount.toString()}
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
                <span className="workspace-badge workspace-neutral shrink-0 self-start">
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
                        <span className="sr-only"> for {item.title}</span>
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
                          <SubmitAction
                            className="workspace-secondary"
                            label={`Archive ${item.title}`}
                            pendingLabel="Archiving…"
                            review={{
                              heading: "Archive this listing?",
                              subject: item.title,
                              explanation:
                                "This changes the listing from published to archived.",
                              confirm: "Archive listing",
                              destructive: true,
                            }}
                          >
                            <Archive aria-hidden="true" className="h-4 w-4" />
                            Archive
                          </SubmitAction>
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
                        <SubmitAction
                          label={`Acknowledge ${bucket.title} for ${item.title}`}
                          pendingLabel="Acknowledging…"
                          review={{
                            heading: "Acknowledge this issue?",
                            subject: item.title,
                            explanation: `${item.description} This issue will stay hidden from future checks for this record. The record itself stays unchanged.`,
                            confirm: "Acknowledge issue",
                          }}
                        >
                          <CheckCircle2
                            aria-hidden="true"
                            className="h-4 w-4"
                          />
                          Acknowledge
                        </SubmitAction>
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
