import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  databaseCalendarDateKey,
  getStudentCalendarWindow,
} from "@/lib/notifications/reminder-schedule";
import { defaultPageSize } from "@/lib/pagination";
import {
  applicationProgressFromCounts,
  documentTaskTypes,
  submissionTaskTypes,
  getApplicationNextAction,
  type ApplicationTaskLike,
} from "@/lib/student/application-tasks";
import { taskPriorityOrder } from "@/lib/student/task-page";

type Db = Pick<Prisma.TransactionClient, "$queryRaw">;
type Target = {
  id: string;
  opportunityId: string;
  canSubmit: boolean;
  completionPercent?: number;
};
type SummaryRequest = {
  studentProfileId: string;
  applications: Target[];
  now: Date;
  timezone: string;
  mode?: "display" | "progress" | "mutation";
};
type Counts = {
  total: number;
  completedRequired: number;
  requiredTotal: number;
  hasStructuredPlan: boolean;
};
type SummaryRow = Counts & { applicationId: string } & (
    ApplicationTaskLike | { id: null }
  );

const taskFields = Prisma.sql`t.id,t.label AS title,t.type::text AS type,t.status::text AS status,
  t.required,t."dueAt",t."sortOrder"`;

function ownedScope(studentProfileId: string, ids: string[]) {
  if (ids.length > defaultPageSize)
    throw new Error("Too many application summaries.");
  return Prisma.sql`a.id=ANY(${ids}::text[]) AND a."studentProfileId"=${studentProfileId}
    AND (o.visibility='PUBLIC_DIRECTORY' OR (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${studentProfileId}))`;
}

// Return one aggregate and at most one suggested task per owned application.
// Suppress submission tasks while ANY required non-submission task is open,
// even if the blocker is on a later page. Match nextActionRank's priorities.
export async function readTaskSummaries(
  {
    studentProfileId,
    applications,
    now,
    timezone,
    mode = "display",
  }: SummaryRequest,
  db: Db = prisma,
) {
  const byId = new Map(applications.map((a) => [a.id, a]));
  const scope = ownedScope(studentProfileId, [...byId.keys()]);
  const canSubmitIds = applications.filter((a) => a.canSubmit).map((a) => a.id);
  const { start, end } = getStudentCalendarWindow(now, timezone);
  const today = databaseCalendarDateKey(start);
  const weekEnd = databaseCalendarDateKey(end);
  const submission = Prisma.sql`t.type::text=ANY(${[...submissionTaskTypes]}::text[])`;
  const document = Prisma.sql`t.type::text=ANY(${[...documentTaskTypes]}::text[])`;
  const open = Prisma.sql`t.status NOT IN ('COMPLETE','SKIPPED')`;
  const next = Prisma.sql`LEFT JOIN LATERAL (
     SELECT ${taskFields}
     FROM "ApplicationChecklistItem" t
     WHERE t."applicationId"=a.id AND ${open}
       AND (NOT (${submission}) OR (NOT stats.blocked AND a.id=ANY(${canSubmitIds}::text[])))
     ORDER BY CASE
       WHEN t.required AND t."dueAt"<${today}::date THEN 0
       WHEN t.required AND t."dueAt"<=${weekEnd}::date THEN 1
       WHEN ${document} AND t.status='BLOCKED' THEN 2
       WHEN t.required AND ${document} THEN 3
       WHEN ${submission} THEN 4
       WHEN t.type IN ('SCHEDULE_INTERVIEW','PREPARE_FOR_INTERVIEW') THEN 5
       WHEN t.type='SEND_FOLLOW_UP' THEN 6
       WHEN t.type='REPORT_OUTCOME' THEN 7
       WHEN t.required THEN 8 ELSE 9 END,
       ${taskPriorityOrder(mode !== "mutation")}
     LIMIT 1
    ) chosen ON true`;
  const rows = !byId.size
    ? []
    : await db.$queryRaw<SummaryRow[]>`
    SELECT a.id AS "applicationId",stats.*, ${mode === "progress" ? Prisma.sql`NULL::text AS id` : Prisma.sql`chosen.*`}
    FROM "Application" a JOIN "Opportunity" o ON o.id=a."opportunityId"
    CROSS JOIN LATERAL (
      SELECT count(*)::int AS total,
        count(*) FILTER(WHERE t.required AND t.status<>'SKIPPED')::int AS "requiredTotal",
        count(*) FILTER(WHERE t.required AND t.status='COMPLETE')::int AS "completedRequired",
        coalesce(bool_or(nullif(t."taskKey",'') IS NOT NULL),false) AS "hasStructuredPlan",
        coalesce(bool_or(t.required AND ${open} AND NOT (${submission})),false) AS blocked
      FROM "ApplicationChecklistItem" t WHERE t."applicationId"=a.id
    ) stats
    ${mode === "progress" ? Prisma.empty : next}
    WHERE ${scope}`;
  return new Map(
    rows.map((row) => {
      const target = byId.get(row.applicationId)!;
      const nextAction =
        row.id === null
          ? null
          : getApplicationNextAction(
              [row],
              {
                applicationId: target.id,
                opportunityId: target.opportunityId,
                canSubmit: target.canSubmit,
              },
              now,
              timezone,
            );
      return [
        target.id,
        {
          progress: applicationProgressFromCounts(
            row,
            target.completionPercent,
          ),
          hasStructuredPlan: row.hasStructuredPlan,
          nextAction,
        },
      ] as const;
    }),
  );
}

export async function applicationDerivedFields(
  db: Db,
  studentProfileId: string,
  app: Target,
  now: Date,
) {
  // The persisted snapshot historically uses UTC and omits creation time as
  // a tie breaker. Dashboard and workspace previews use their local timezone.
  const summaries = await readTaskSummaries(
    {
      studentProfileId,
      applications: [app],
      now,
      timezone: "UTC",
      mode: "mutation",
    },
    db,
  );
  const summary = summaries.get(app.id);
  if (!summary) throw new Error("Application ownership changed.");
  return {
    completionPercent: summary.progress.percent,
    nextAction: summary.nextAction?.task.title ?? null,
  };
}

export async function dashboardUrgentTasks(
  studentProfileId: string,
  ids: string[],
  db: Db = prisma,
) {
  if (!ids.length) return [];
  const scope = ownedScope(studentProfileId, ids);
  return db.$queryRaw<
    ApplicationTaskLike[]
  >`SELECT ${taskFields},t."applicationId"
    FROM "ApplicationChecklistItem" t
    JOIN "Application" a ON a.id=t."applicationId"
    JOIN "Opportunity" o ON o.id=a."opportunityId"
    WHERE ${scope} AND t.status NOT IN ('COMPLETE','SKIPPED')
    ORDER BY ${taskPriorityOrder()} LIMIT 5`;
}
