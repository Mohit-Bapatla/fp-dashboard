import {
  BarChart3,
  Building2,
  FileClock,
  LifeBuoy,
  ListChecks,
  MailCheck,
  Rocket,
  Users,
  Workflow,
} from "lucide-react";
import Link from "next/link";

import { DashboardHeading } from "./dashboard-heading";
import {
  OverviewPanel,
  QueueList,
  QuickLinks,
  StatusBreakdown,
  countRows,
  type StatusCounts,
} from "./overview";
import { StatCard, StatGroup } from "./stat-card";

export type StaffOverviewProps = {
  placements: StatusCounts;
  tasks: StatusCounts;
  partners: number;
  contacts: number;
  dueContacts: number;
  dueTasks: number;
  mine: StatusCounts;
  myOverdue: number;
};

export function StaffOverview({
  placements,
  tasks,
  partners,
  contacts,
  dueContacts,
  dueTasks,
  mine,
  myOverdue,
}: StaffOverviewProps) {
  const totalRequests = countRows(placements);
  const activeRequests =
    totalRequests - countRows(placements, "PLACED", "CLOSED");
  const completed = countRows(mine, "COMPLETED");
  const open = countRows(mine) - completed;
  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading eyebrow="Operations" title="Staff Dashboard">
        <Link
          className="workspace-secondary"
          href="/dashboard/staff/tasks?view=mine"
          prefetch={false}
        >
          <ListChecks aria-hidden size={17} /> My tasks
        </Link>
        <Link
          className="workspace-action"
          href="/dashboard/staff/placement-requests"
          prefetch={false}
        >
          Open placement queue
        </Link>
      </DashboardHeading>
      <StatGroup label="Workload">
        <StatCard
          label="Assigned to me"
          href="/dashboard/staff/tasks?view=mine"
          value={open.toString()}
          helper={`${myOverdue} past due · ${completed} completed`}
        />
        <StatCard
          label="Open placements"
          href="/dashboard/staff/placement-requests"
          value={activeRequests.toString()}
          helper={`Of ${totalRequests} requests`}
        />
        <StatCard
          label="Outreach due"
          href="/dashboard/staff/outreach"
          value={(dueContacts + dueTasks).toString()}
          helper={`${dueContacts} follow-ups · ${dueTasks} tasks`}
        />
        <StatCard
          label="Partners"
          href="/dashboard/staff/partners"
          value={partners.toString()}
          helper={`${contacts} linked contacts`}
        />
      </StatGroup>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <OverviewPanel title="Team priorities">
          <QueueList
            items={[
              {
                label: "Open placements",
                count: activeRequests,
                icon: FileClock,
                href: "/dashboard/staff/placement-requests",
              },
              {
                label: "Contact follow-ups due",
                count: dueContacts,
                icon: Users,
                href: "/dashboard/staff/contacts",
              },
              {
                label: "Outreach tasks due",
                count: dueTasks,
                icon: MailCheck,
                href: "/dashboard/staff/outreach",
              },
              {
                label: "Blocked tasks",
                count: countRows(tasks, "BLOCKED"),
                icon: ListChecks,
                href: "/dashboard/staff/tasks?view=blocked",
              },
            ]}
          />
        </OverviewPanel>
        <div className="space-y-5">
          <OverviewPanel
            title="Outreach activity"
            href="/dashboard/staff/tasks"
            action="Team tasks"
          >
            <StatusBreakdown
              items={tasks}
              empty="No outreach tasks yet. Create a task in the team workspace."
            />
          </OverviewPanel>
          <OverviewPanel
            title="Placement status"
            href="/dashboard/staff/placement-requests"
          >
            <StatusBreakdown
              items={placements}
              empty="No requests yet. The team can assign and prioritize new requests here."
            />
          </OverviewPanel>
        </div>
      </div>
      <QuickLinks
        title="Operations"
        items={[
          {
            label: "Partner CRM",
            href: "/dashboard/staff/partners",
            icon: Building2,
          },
          { label: "Contacts", href: "/dashboard/staff/contacts", icon: Users },
          {
            label: "Analytics",
            href: "/dashboard/staff/analytics",
            icon: BarChart3,
          },
          {
            label: "Automations",
            href: "/dashboard/staff/automations",
            icon: Workflow,
          },
          { label: "Launch", href: "/dashboard/staff/launch", icon: Rocket },
          { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
        ]}
      />
    </div>
  );
}
