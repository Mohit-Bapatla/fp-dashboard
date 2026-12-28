import { ArrowDown, SlidersHorizontal } from "lucide-react";
import Link from "next/link";

import { statusOptions } from "@/app/dashboard/student/applications/filters";
import { statusLabel } from "@/components/dashboard/overview";
import { canSubmitExistingApplication } from "@/lib/student/application-workspace";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import styles from "./application-tracker.module.css";

type TrackerView = "all" | "active" | "history";

export function TrackerFilters({
  view,
  status,
  totals,
}: {
  view: string;
  status: string;
  totals: Record<TrackerView, number>;
}) {
  const base = "/dashboard/student/applications";
  return (
    <div className={styles.filters}>
      <nav aria-label="Application views">
        {(["active", "history", "all"] as const).map((key) => (
          <Link
            key={key}
            href={base + "?view=" + key}
            prefetch={false}
            aria-current={view === key ? "page" : undefined}
          >
            {statusLabel(key)}{" "}
            <span>{totals[key].toLocaleString("en-US")}</span>
          </Link>
        ))}
      </nav>
      <form key={view + status}>
        <input type="hidden" name="view" value={view} />
        <label>
          <span className="sr-only">Status</span>
          <select
            name="status"
            className="workspace-field"
            defaultValue={status}
          >
            <option value="">Any status</option>
            {statusOptions.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <button className="workspace-secondary" type="submit">
          <SlidersHorizontal aria-hidden size={15} />
          Apply filters
        </button>
        {status && (
          <Link
            href={base + "?view=" + view}
            prefetch={false}
            className="workspace-link"
          >
            Clear
          </Link>
        )}
      </form>
    </div>
  );
}

type IndexEntry = {
  id: string;
  status: ApplicationStatus;
  opportunity: { title: string };
  progress: { percent: number };
};
type Stage = "Preparation" | "Submitted" | "Accepted" | "History";
function stageFor({ status }: IndexEntry): Stage {
  if (canSubmitExistingApplication(status)) return "Preparation";
  if (status === "REJECTED" || status === "WITHDRAWN") return "History";
  if (status === "ACCEPTED") return "Accepted";
  return "Submitted";
}

// Jump links deliberately leave statuses read-only. Preparation progress and a
// submission or partner decision are separate, even at 100% readiness.
export function ApplicationIndex({
  applications,
}: {
  applications: IndexEntry[];
}) {
  if (applications.length < 2) return null;
  const groups = (["Preparation", "Submitted", "Accepted", "History"] as const)
    .map((stage) => ({
      stage,
      entries: applications.filter((a) => stageFor(a) === stage),
    }))
    .filter((group) => group.entries.length);
  return (
    <details className={styles.index}>
      <summary>
        Jump to an application{" "}
        <span>{applications.length.toLocaleString("en-US")} shown</span>
      </summary>
      <div>
        {groups.map(({ stage, entries }) => (
          <section key={stage}>
            <h2>{stage}</h2>
            <ul>
              {entries.map(({ id, opportunity, status, progress }) => (
                <li key={id}>
                  <a href={"#application-" + id}>
                    <span>
                      <strong>{opportunity.title}</strong>
                      <small>
                        {statusLabel(status)}
                        {stage === "Preparation" &&
                          " · " + progress.percent + "% ready"}
                      </small>
                    </span>
                    <ArrowDown size={15} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  );
}
