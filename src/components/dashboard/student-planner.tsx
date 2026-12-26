import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  CalendarDays,
  ClipboardCheck,
  Plus,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";

import { DashboardHeading } from "./dashboard-heading";
import { OverviewPanel, QuickLinks } from "./overview";
import styles from "./planner.module.css";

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
  priority?: "overdue" | "today";
};

type StudentPlannerProps = {
  firstName: string | null;
  tasks: StudentAction[];
  deadlines: UpcomingDeadline[];
};

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

function Deadlines({ items }: { items: UpcomingDeadline[] }) {
  return (
    <section id="deadlines" className={styles.deadlines} tabIndex={-1}>
      <div className={styles.book}>
        <h2>
          Upcoming <em>deadlines</em>
        </h2>
        <Image
          src="/model/atelier/portfolio-sm.webp"
          alt=""
          width={583}
          height={389}
          unoptimized
        />
      </div>
      {items.length ? (
        <ol>
          {items.map(({ id, title, href, date, source }) => {
            const iso = date.toISOString();
            const timed = date.getTime() % 86_400_000 !== 0;
            return (
              <li key={id}>
                <Link prefetch={false} href={href}>
                  <time dateTime={timed ? iso : iso.slice(0, 10)}>
                    <span className="sr-only">
                      {formatOfficialDeadline(date)}
                    </span>
                    <span aria-hidden>{monthFormat.format(date)}</span>
                    <strong aria-hidden>{date.getUTCDate()}</strong>
                  </time>
                  <span>
                    <strong>{title}</strong>
                    <span className={styles.source}>
                      {source}{" "}
                      <span aria-hidden>
                        · {date.getUTCFullYear()}
                        {timed && ` · ${iso.slice(11, 16)} UTC`}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight size={17} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <p>
          Save a listing or start an application with a deadline to see its date
          here.
        </p>
      )}
      <Link
        className={styles.saved}
        href="/dashboard/student/saved"
        prefetch={false}
      >
        View saved <ArrowRight aria-hidden size={16} />
      </Link>
    </section>
  );
}

export function StudentPlanner({
  firstName,
  tasks,
  deadlines,
}: StudentPlannerProps) {
  return (
    <div className={styles.planner}>
      <DashboardHeading
        eyebrow={
          tasks.length
            ? firstName && Array.from(firstName).length <= 24
              ? "Welcome back, " + firstName
              : "Student planner"
            : undefined
        }
        title={
          <>
            <span className="sr-only">Student dashboard · </span>
            {tasks.length ? (
              <>
                What needs <em>your attention</em>
              </>
            ) : deadlines.length ? (
              <>
                Upcoming <em>dates</em>
              </>
            ) : (
              <>
                Plan your <em>next application</em>
              </>
            )}
          </>
        }
      >
        <Link
          className="workspace-action"
          href="/dashboard/student/discover"
          prefetch={false}
        >
          Discover opportunities <ArrowRight aria-hidden size={17} />
        </Link>
        <Link
          className="workspace-link"
          href="/dashboard/student/opportunities/add-external"
          prefetch={false}
        >
          <Plus aria-hidden size={16} /> Add external application
        </Link>
      </DashboardHeading>
      {deadlines.length > 0 && (
        <a href="#deadlines" className={styles.nextDeadline}>
          <CalendarDays aria-hidden size={17} /> Next application deadline ·{" "}
          {formatOfficialDeadline(deadlines[0].date)}
          <ArrowRight aria-hidden size={16} />
        </a>
      )}
      <div className={styles.agenda}>
        <OverviewPanel
          title="Next steps"
          href="/dashboard/student/tasks"
          action="All tasks"
        >
          {tasks.length > 0 ? (
            <ol className={styles.steps}>
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link prefetch={false} href={task.href}>
                    <div>
                      <p className={styles.when}>
                        {task.priority && (
                          <strong data-priority={task.priority}>
                            {task.priority === "today" ? "Today" : "Overdue"}
                          </strong>
                        )}
                        {task.priority === "today" &&
                        task.due.toLowerCase() === "today" ? null : (
                          <>{task.due} · </>
                        )}
                        {task.required ? "Required" : "Optional"}
                      </p>
                      <h3>{task.title}</h3>
                      <p>{task.opportunity}</p>
                      {!task.priority && (
                        <p className={styles.reason}>{task.reason}</p>
                      )}
                    </div>
                    <span className={styles.go}>
                      <ArrowRight aria-hidden size={18} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <div className={styles.caughtUp}>
              <h3>No open tasks on recent applications.</h3>
              <p>
                Find a program to prepare for, or add an application you’re
                working on elsewhere.
              </p>
              <Link
                className="workspace-link"
                href="/dashboard/student/opportunities"
                prefetch={false}
              >
                Browse opportunities <ArrowRight aria-hidden size={16} />
              </Link>
            </div>
          )}
        </OverviewPanel>
        <Deadlines items={deadlines} />
      </div>
      <QuickLinks
        title="My plan"
        items={[
          {
            label: "Saved opportunities",
            icon: Heart,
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
    </div>
  );
}
