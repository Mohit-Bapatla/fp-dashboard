import { RecordTable } from "@/components/dashboard/record-table";
import { submittedApplicationScope } from "@/lib/applications/submission";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { AutomationRunPanel } from "@/components/staff/automation-run-panel";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";

function daysAgo(days: number, now: Date) {
  const date = new Date(now);
  date.setDate(date.getDate() - days);

  return date;
}

function hoursAgo(hours: number, now: Date) {
  const date = new Date(now);
  date.setHours(date.getHours() - hours);

  return date;
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getRunSummary(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const record = metadata as {
    durationMs?: unknown;
    errors?: unknown;
    source?: unknown;
    success?: unknown;
    totals?: unknown;
  };
  const totals =
    record.totals && typeof record.totals === "object"
      ? (record.totals as {
          changed?: unknown;
          deduped?: unknown;
          notificationsCreated?: unknown;
          scanned?: unknown;
        })
      : null;

  return {
    changed: typeof totals?.changed === "number" ? totals.changed : 0,
    deduped: typeof totals?.deduped === "number" ? totals.deduped : 0,
    durationMs:
      typeof record.durationMs === "number" ? `${record.durationMs}ms` : "-",
    errors: Array.isArray(record.errors) ? record.errors.length : 0,
    notifications:
      typeof totals?.notificationsCreated === "number"
        ? totals.notificationsCreated
        : 0,
    scanned: typeof totals?.scanned === "number" ? totals.scanned : 0,
    source: typeof record.source === "string" ? record.source : "-",
    success: record.success === true,
  };
}

export default async function StaffAutomationsPage() {
  await assertPlacementQueueAccess();

  const now = new Date();
  const stalePlacementCutoff = hoursAgo(48, now);
  const applicationReviewCutoff = daysAgo(7, now);
  const [
    expiredOpportunityCount,
    stalePlacementRequestCount,
    duePartnerFollowUpCount,
    dueContactFollowUpCount,
    delayedApplicationCount,
    overdueTaskCount,
    recentRuns,
  ] = await Promise.all([
    prisma.opportunity.count({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
        deadline: {
          lt: now,
        },
        status: {
          notIn: ["CLOSED", "ARCHIVED", "REJECTED"],
        },
      },
    }),
    prisma.placementRequest.count({
      where: {
        status: {
          notIn: ["PLACED", "CLOSED"],
        },
        updatedAt: {
          lte: stalePlacementCutoff,
        },
      },
    }),
    prisma.partnerOrganization.count({
      where: {
        isSystemPlaceholder: false,
        nextFollowUpAt: {
          lte: now,
        },
      },
    }),
    prisma.outreachContact.count({
      where: {
        nextFollowUpAt: {
          lte: now,
        },
      },
    }),
    prisma.application.count({
      where: {
        ...submittedApplicationScope,
        OR: [
          {
            reviewedAt: {
              lte: applicationReviewCutoff,
            },
          },
          {
            reviewedAt: null,
            updatedAt: {
              lte: applicationReviewCutoff,
            },
          },
        ],
        status: "UNDER_REVIEW",
        opportunity: {
          visibility: "PUBLIC_DIRECTORY",
          organization: { isSystemPlaceholder: false },
        },
      },
    }),
    prisma.outreachTask.count({
      where: {
        dueAt: {
          lt: now,
        },
        status: {
          not: "COMPLETED",
        },
      },
    }),
    prisma.auditLog.findMany({
      where: {
        action: "AUTOMATION_RUN_COMPLETED",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 10,
      select: {
        actor: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        entityId: true,
        id: true,
        metadata: true,
      },
    }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Operational workflows"
        title="Automations"
        description="Check listings, requests, reviews and outreach for overdue work. Review each run below."
      />

      <StatGroup>
        <StatCard
          helper="Expired opportunities eligible to close."
          label="Expired"
          value={expiredOpportunityCount.toString()}
        />
        <StatCard
          helper="Active requests unchanged for 48+ hours."
          label="Stale requests"
          value={stalePlacementRequestCount.toString()}
        />
        <StatCard
          helper="Partner and contact follow-ups due now."
          label="Follow-ups due"
          value={(duePartnerFollowUpCount + dueContactFollowUpCount).toString()}
        />
        <StatCard
          helper="Applications under review for 7+ days."
          label="Review delays"
          value={delayedApplicationCount.toString()}
        />
        <StatCard
          helper="Open outreach tasks past due."
          label="Overdue tasks"
          value={overdueTaskCount.toString()}
        />
      </StatGroup>

      <AutomationRunPanel />

      <section>
        <h2 className="workspace-title" id="recent-automation-runs-heading">
          Recent automation runs
        </h2>
        {recentRuns.length > 0 ? (
          <div className="mt-4">
            <RecordTable
              label="Recent automation runs"
              rows={recentRuns.map((run) => ({
                id: run.id,
                started: run.createdAt,
                summary: getRunSummary(run.metadata),
              }))}
              columns={[
                {
                  label: "Started",
                  width: "20%",
                  render: (run) => formatDateTime(run.started),
                },
                {
                  label: "Source",
                  render: (run) => run.summary?.source ?? "—",
                },
                {
                  label: "Scanned",
                  render: (run) => run.summary?.scanned ?? "—",
                },
                {
                  label: "Changed",
                  render: (run) => run.summary?.changed ?? "—",
                },
                {
                  label: "Notified",
                  render: (run) => run.summary?.notifications ?? "—",
                },
                {
                  label: "Skipped",
                  render: (run) => run.summary?.deduped ?? "—",
                },
                {
                  label: "Status",
                  width: "17%",
                  render: (run) =>
                    run.summary?.success ? (
                      <span className="workspace-badge workspace-positive">
                        Completed
                      </span>
                    ) : (
                      <span className="workspace-badge workspace-flag">
                        Needs review
                      </span>
                    ),
                },
              ]}
            />
          </div>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
            No automation runs have been logged yet.
          </p>
        )}
      </section>
    </div>
  );
}
