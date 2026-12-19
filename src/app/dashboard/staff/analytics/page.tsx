import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import {
  countRows,
  OverviewPanel,
  StatusBreakdown,
} from "@/components/dashboard/overview";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { prisma } from "@/lib/db/prisma";
import { assertPlacementQueueAccess } from "@/lib/placement-requests/authorization";
import { visibleOutreachTaskScope } from "../task-scope";

export default async function StaffAnalyticsPage() {
  await assertPlacementQueueAccess();
  const [placements, tasks, overdueTasks] = await Promise.all([
    prisma.placementRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.outreachTask.groupBy({
      by: ["status"],
      where: visibleOutreachTaskScope,
      _count: { _all: true },
    }),
    prisma.outreachTask.count({
      where: {
        ...visibleOutreachTaskScope,
        dueAt: { lt: new Date() },
        status: { not: "COMPLETED" },
      },
    }),
  ]);
  const open =
    countRows(placements) - countRows(placements, "CLOSED", "PLACED");
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Team activity"
        title="Analytics"
        description="Check the current placement queue and see how the team’s outreach tasks are progressing."
      />
      <StatGroup label="Placement and outreach totals">
        <StatCard
          helper="Awaiting placement or closure"
          label="Open placement requests"
          value={open.toString()}
          href="/dashboard/staff/placement-requests"
        />
        <StatCard
          helper="Past their due date"
          label="Overdue outreach tasks"
          value={overdueTasks.toString()}
          href="/dashboard/staff/outreach"
        />
        <StatCard
          helper="All completed outreach"
          label="Completed tasks"
          value={countRows(tasks, "COMPLETED").toString()}
          href="/dashboard/staff/tasks?view=completed"
        />
      </StatGroup>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <OverviewPanel
          title="Placement requests"
          href="/dashboard/staff/placement-requests"
          action="Open queue"
        >
          <StatusBreakdown
            items={placements}
            empty="No placement requests yet."
          />
        </OverviewPanel>
        <OverviewPanel
          title="Outreach tasks"
          href="/dashboard/staff/tasks"
          action="View tasks"
        >
          <StatusBreakdown
            items={tasks}
            empty="Create a task to start tracking outreach activity."
          />
        </OverviewPanel>
      </div>
    </div>
  );
}
