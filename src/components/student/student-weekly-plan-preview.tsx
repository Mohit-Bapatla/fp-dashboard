import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type {
  StudentWeeklyPlan,
  WeeklyPlanItemCategory,
} from "@/lib/student/weekly-plan";

const categoryLabels: Record<WeeklyPlanItemCategory, string> = {
  CONFIRMATION: "Confirm",
  DEADLINE: "Deadline",
  DUE_SOON: "Due soon",
  INTERVIEW: "Interview",
  NEW_OPPORTUNITY: "New match",
  OPENING: "Opening",
  OVERDUE: "Overdue",
};

export function StudentWeeklyPlanPreview({
  plan,
}: {
  plan: StudentWeeklyPlan;
}) {
  return (
    <section
      className="max-w-[69rem] border-t border-border pt-6"
      id="weekly-plan"
    >
      <div>
        <h2 className="workspace-title">Your FP plan for this week</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Built from application deadlines, required tasks, interviews, and
          verified opportunities. Dates follow {plan.timezone}.
        </p>
      </div>

      {plan.items.length === 0 ? (
        <div className="mt-4 text-sm leading-6 text-muted-foreground">
          Nothing urgent is scheduled this week. FP will not send an empty
          weekly digest.
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {plan.items.map((item) => (
            <li className="border-t border-border py-4" key={item.key}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className="text-sm font-semibold text-primary">
                    {categoryLabels[item.category]}
                  </span>
                  <h3 className="mt-2 workspace-title">{item.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
                <Link className="workspace-link" href={item.actionUrl}>
                  Open
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
