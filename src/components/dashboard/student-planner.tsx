import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  ClipboardCheck,
  Plus,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { DashboardHeading } from "./dashboard-heading";
import { ActivityList, OverviewPanel, QuickLinks } from "./overview";
import styles from "./overview.module.css";

type UpcomingDeadline = {
  id: string;
  title: string;
  href: string;
  date: Date;
  source: "Saved" | "Application";
};

type StudentAction = {
  id: string;
  title: string;
  href: string;
  due: string;
  required: boolean;
  opportunity: string;
  reason: string;
};

type StudentPlannerProps = {
  firstName: string | null;
  tasks: StudentAction[];
  deadlines: UpcomingDeadline[];
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function StudentPlanner({
  firstName,
  tasks,
  deadlines,
}: StudentPlannerProps) {
  return (
    <>
      <DashboardHeading
        eyebrow={firstName ? "Welcome back, " + firstName : "Student planner"}
        title="What needs your attention"
      >
        <Link
          className="workspace-secondary"
          href="/dashboard/student/opportunities/add-external"
          prefetch={false}
        >
          <Plus aria-hidden size={16} /> Add external application
        </Link>
        <Link
          className="workspace-action"
          href="/dashboard/student/discover"
          prefetch={false}
        >
          Discover opportunities <ArrowRight aria-hidden size={16} />
        </Link>
      </DashboardHeading>
      <QuickLinks
        title="My plan"
        items={[
          {
            label: "Saved opportunities",
            icon: Bookmark,
            href: "/dashboard/student/saved",
          },
          {
            label: "Applications",
            icon: ClipboardCheck,
            href: "/dashboard/student/applications",
          },
          {
            label: "Events",
            icon: CalendarDays,
            href: "/dashboard/student/events",
          },
          {
            label: "Profile and resume",
            icon: UserRound,
            href: "/dashboard/student/profile",
          },
        ]}
      />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <OverviewPanel
          title="Next steps"
          href="/dashboard/student/tasks"
          action="All tasks"
        >
          {tasks.length > 0 ? (
            <ul className={styles.nextSteps}>
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link prefetch={false} href={task.href}>
                    <div>
                      <span>
                        {task.due} · {task.required ? "Required" : "Optional"}
                      </span>
                      <h3>{task.title}</h3>
                      <p>{task.opportunity}</p>
                      <p>{task.reason}</p>
                    </div>
                    <ArrowRight aria-hidden size={17} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>
              No open tasks on recent applications.{" "}
              <Link
                className="underline underline-offset-4 text-primary"
                href="/dashboard/student/opportunities"
                prefetch={false}
              >
                Browse opportunities
              </Link>{" "}
              or add an external application to get started.
            </p>
          )}
        </OverviewPanel>
        <OverviewPanel
          title="Upcoming deadlines"
          href="/dashboard/student/saved"
          action="View saved"
        >
          <ActivityList
            items={deadlines.map(({ id, title, source, href, date }) => ({
              id,
              title,
              href,
              subtitle: source,
              meta: dateFormat.format(date),
            }))}
            empty="Dates will appear here when you save a listing or start an application with a deadline."
          />
        </OverviewPanel>
      </div>
    </>
  );
}
