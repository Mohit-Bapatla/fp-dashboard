import { ArrowRight, CalendarClock, CalendarDays } from "lucide-react";
import Link from "next/link";

import { formatOfficialDeadline } from "@/lib/opportunities/official-deadline";
import type {
  ApplicationTaskProgress,
  ApplicationTaskLike,
  CalculatedApplicationNextAction,
} from "@/lib/student/application-tasks";
import styles from "./application-workspace.module.css";

function DateValue({ value }: { value: Date | null }) {
  if (!value) return <>Not specified</>;
  const iso = value.toISOString();
  return (
    <time dateTime={iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso}>
      {formatOfficialDeadline(value)}
    </time>
  );
}

export function ApplicationWorkspaceOverview({
  availability,
  studentEntered = false,
  officialDeadline,
  targetDeadline,
  progress,
  nextAction,
}: {
  availability: string;
  studentEntered?: boolean;
  officialDeadline: Date | null;
  targetDeadline: Date | null;
  progress: ApplicationTaskProgress;
  nextAction: CalculatedApplicationNextAction<ApplicationTaskLike> | null;
}) {
  return (
    <div className={styles.overview}>
      <dl className={styles.ledger}>
        <div>
          <dt>Applications</dt>
          <dd>{studentEntered ? "Confirm with host" : availability}</dd>
        </div>
        <div>
          <dt>
            <CalendarDays aria-hidden size={16} />{" "}
            {studentEntered ? "Deadline you entered" : "Official deadline"}
          </dt>
          <dd>
            <DateValue value={officialDeadline} />
          </dd>
        </div>
        <div>
          <dt>
            <CalendarClock aria-hidden size={16} /> Personal target
          </dt>
          <dd>
            {targetDeadline ? (
              <DateValue value={targetDeadline} />
            ) : (
              <a href="#workspace-plan">Set a target</a>
            )}
          </dd>
        </div>
        <div className={styles.progress}>
          <dt>Preparation</dt>
          <dd>
            <strong>{progress.percent}%</strong>
            <progress
              aria-label="Application preparation"
              value={progress.percent}
              max={100}
            />
            <span>
              {progress.requiredTotal
                ? `${progress.completedRequired} of ${progress.requiredTotal} required tasks`
                : progress.usesLegacyFallback
                  ? "Saved progress"
                  : "No required tasks left"}
            </span>
          </dd>
        </div>
      </dl>
      {nextAction && (
        <section className={styles.next}>
          <div>
            <p>Next action</p>
            <h2>{nextAction.task.title}</h2>
            <p>
              {nextAction.task.required
                ? nextAction.whyItMatters
                : "Optional step in your plan."}
            </p>
          </div>
          <Link
            className="workspace-action"
            prefetch={false}
            href={nextAction.href}
          >
            Open next action <ArrowRight aria-hidden size={18} />
          </Link>
        </section>
      )}
    </div>
  );
}
