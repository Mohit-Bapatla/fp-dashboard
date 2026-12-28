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
import styles from "./overview.module.css";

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
      <DashboardHeading title="Staff Dashboard">
        <Link
          className="workspace-secondary"
          href="/dashboard/staff/placement-requests"
          prefetch={false}
        >
          Open placement queue
        </Link>
      </DashboardHeading>
      <div className={styles.shift}>
        <section className={styles.assignment}>
          <h2>
            Assigned to <em>me</em>
          </h2>
          <p>
            <strong>{open.toLocaleString("en-US")}</strong> open{" "}
            {open === 1 ? "task" : "tasks"}
          </p>
          <p>
            {myOverdue.toLocaleString("en-US")} past due ·{" "}
            {completed.toLocaleString("en-US")} completed
          </p>
          <Link
            className="workspace-action"
            href="/dashboard/staff/tasks?view=mine"
            prefetch={false}
          >
            <ListChecks aria-hidden size={17} /> My tasks
          </Link>
        </section>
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
      </div>
      <div className={styles.workloads}>
        <div className={styles.report}>
          <p>
            Outreach due{" "}
            <strong>{(dueContacts + dueTasks).toLocaleString("en-US")}</strong>
          </p>
          <p>
            <Link
              className="workspace-link"
              href="/dashboard/staff/partners"
              prefetch={false}
            >
              {partners.toLocaleString("en-US")} partners
            </Link>
            {" · "}
            {contacts.toLocaleString("en-US")} linked contacts
          </p>
        </div>
        <div className={styles.distributions}>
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
            <p className="mt-2 text-sm text-muted-foreground">
              {activeRequests.toLocaleString("en-US")} open ·{" "}
              {totalRequests.toLocaleString("en-US")} total requests
            </p>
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
