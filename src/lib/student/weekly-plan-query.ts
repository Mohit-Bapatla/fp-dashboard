import { programVisibleSince } from "@/lib/opportunities/program-end";
import "server-only";
import { Prisma } from "@/generated/prisma/client";
import {
  ApplicationStatus,
  ApplicationTaskType,
} from "@/generated/prisma/enums";
import { getStudentCalendarWindow } from "@/lib/notifications/reminder-schedule";
import { isApplicationTaskReminderRelevant } from "@/lib/notifications/student-reminder-rules";
import { preparableAvailabilityStatuses } from "@/lib/opportunities/student-visibility";
import type { WeeklyPlanItemCategory } from "./weekly-plan";

export const categoryPriority: Record<WeeklyPlanItemCategory, number> = {
  OVERDUE: 0,
  DEADLINE: 1,
  DUE_SOON: 2,
  CONFIRMATION: 3,
  INTERVIEW: 4,
  OPENING: 5,
  NEW_OPPORTUNITY: 6,
};
const preSubmissionStatuses = [
  "DRAFT",
  "SAVED",
  "PLANNING",
  "PREPARING",
  "WAITING_FOR_RECOMMENDATION",
  "READY_TO_SUBMIT",
] satisfies ApplicationStatus[];

// Derive the SQL groups directly from the reminder rules. No private task
// labels, free-text notes, links or interview messages are read.
function taskRelevance() {
  const groups = new Map<
    string,
    { statuses: ApplicationStatus[]; types: ApplicationTaskType[] }
  >();
  for (const type of Object.values(ApplicationTaskType)) {
    const statuses = Object.values(ApplicationStatus).filter((status) =>
      isApplicationTaskReminderRelevant(type, status),
    );
    if (!statuses.length) continue;
    const key = statuses.join(",");
    const group = groups.get(key) ?? {
      statuses,
      types: [] as ApplicationTaskType[],
    };
    group.types.push(type);
    groups.set(key, group);
  }
  if (!groups.size) return Prisma.sql`FALSE`;
  return Prisma.join(
    [...groups.values()].map(
      ({ statuses, types }) => Prisma.sql`
   (a.status=ANY(${statuses}::"ApplicationStatus"[]) AND t.type=ANY(${types}::"ApplicationTaskType"[]))`,
    ),
    " OR ",
  );
}
const relevant = taskRelevance();

type BaseRow = {
  priority: number;
  source: string;
  title: string;
  organization: string;
  application: string | null;
  taskType: ApplicationTaskType | null;
};
export type WeeklyRow = BaseRow &
  (
    | { kind: "confirmation"; date: null }
    | {
        kind: "deadline" | "target" | "interview" | "opening" | "task";
        date: Date;
      }
  );

export function weeklyCursorSql(
  studentProfileId: string,
  now: Date,
  timezone: string,
) {
  const { start, end } = getStudentCalendarWindow(now, timezone);
  // Cover the UTC day on either side of the local calendar window. Node
  // applies the exact boundaries using the same timezone data as the labels.
  const lower = new Date(+start - 86400000).toISOString();
  const upper = new Date(+end + 2 * 86400000).toISOString();
  const priority = (key: WeeklyPlanItemCategory) =>
    Prisma.sql`${categoryPriority[key]}::int`;
  const pre = Prisma.sql`a.status=ANY(${preSubmissionStatuses}::"ApplicationStatus"[])`;
  // Probe interviews by application. Comparing status as text avoids an
  // index bitmap of all scheduled interviews for every application when
  // planner estimates lag a large change in history.
  // A student can keep a personal target, tasks and scheduled interviews
  // after a public program ends. Only its official dates stop appearing.
  const activeProgram = Prisma.sql`(o.visibility='STUDENT_PRIVATE' OR o."endsAt" IS NULL OR o."endsAt">=${programVisibleSince(now).toISOString()}::timestamp)`;
  const scheduled = Prisma.sql`coalesce(i."scheduledAt",s."startsAt")`;
  return Prisma.sql`DECLARE weekly_plan NO SCROLL CURSOR FOR
   WITH applications AS MATERIALIZED (
     SELECT a.id,a.status,a."targetDeadline",o.id AS opportunity,o.title,CASE WHEN ${activeProgram} THEN o.deadline END AS deadline,o."opensAt",
       coalesce(nullif(o."studentOrganizationName",''),org.name) AS organization
     FROM "Application" a JOIN "Opportunity" o ON o.id=a."opportunityId"
       JOIN "PartnerOrganization" org ON org.id=o."organizationId"
     WHERE a."studentProfileId"=${studentProfileId} AND a.status<>'WITHDRAWN'
       AND (o.visibility='PUBLIC_DIRECTORY' OR
         (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${studentProfileId}))
   ), openings AS (
     SELECT a.opportunity AS id FROM applications a
     WHERE a."opensAt" > ${now.toISOString()}::timestamp AND a."opensAt"<${upper}::timestamp
     UNION
     SELECT o.id FROM "SavedOpportunity" s
      JOIN "Opportunity" o ON s."opportunityId"=o.id
      JOIN "PartnerOrganization" org ON org.id=o."organizationId"
     WHERE s."studentProfileId"=${studentProfileId} AND s."dismissedAt" IS NULL
       AND o.visibility='PUBLIC_DIRECTORY' AND o.status IN ('PUBLISHED','CLOSED','ARCHIVED')
       AND o."verificationStatus" IN ('VERIFIED','ARCHIVED')
       AND org."verificationStatus"='VERIFIED' AND NOT org."isSystemPlaceholder"
       AND o."opensAt" > ${now.toISOString()}::timestamp AND o."opensAt"<${upper}::timestamp
   )
   SELECT ${priority("DEADLINE")} AS priority,'deadline' AS kind,a.id AS source,a.id AS application,
       a.title,a.organization,a.deadline AS date,NULL::text AS "taskType"
     FROM applications a WHERE ${pre}
       AND a.deadline>=${lower}::timestamp AND a.deadline<${upper}::timestamp
   UNION ALL
   SELECT ${priority("DUE_SOON")},'target',a.id,a.id,a.title,a.organization,a."targetDeadline",NULL
     FROM applications a WHERE ${pre}
       AND a."targetDeadline">=${lower}::timestamp AND a."targetDeadline"<${upper}::timestamp
   UNION ALL
   SELECT CASE WHEN t."dueAt" IS NULL THEN ${priority("CONFIRMATION")}
         WHEN t."dueAt"<${start.toISOString()}::date THEN ${priority("OVERDUE")}
         ELSE ${priority("DUE_SOON")} END,
       CASE WHEN t."dueAt" IS NULL THEN 'confirmation' ELSE 'task' END,
       t.id,a.id,a.title,a.organization,t."dueAt"::timestamp,t.type::text
     FROM applications a JOIN "ApplicationChecklistItem" t ON t."applicationId"=a.id
     WHERE t.status NOT IN ('COMPLETE','SKIPPED') AND (${relevant})
       AND (t."dueAt"<=${end.toISOString()}::date OR (
         t."dueAt" IS NULL AND t.required AND t.type='CONFIRM_EXTERNAL_SUBMISSION'
         AND NOT EXISTS(
           SELECT 1 FROM "ApplicationChecklistItem" other
           WHERE other."applicationId"=a.id AND other.required
             AND other.status NOT IN ('COMPLETE','SKIPPED')
             AND other.type<>'CONFIRM_EXTERNAL_SUBMISSION'
         )
       ))
   UNION ALL
   SELECT ${priority("INTERVIEW")},'interview',i.id,a.id,a.title,a.organization,${scheduled},NULL
     FROM applications a JOIN "InterviewRequest" i ON i."applicationId"=a.id
       LEFT JOIN "ProposedInterviewSlot" s ON i."selectedSlotId"=s.id AND s."interviewRequestId"=i.id
     WHERE i.status::text='SCHEDULED'
       AND ${scheduled}>=${lower}::timestamp AND ${scheduled}<${upper}::timestamp
   UNION ALL
   SELECT ${priority("OPENING")},'opening',o.id,NULL,o.title,
       coalesce(nullif(o."studentOrganizationName",''),org.name),o."opensAt",NULL
     FROM openings x JOIN "Opportunity" o ON o.id=x.id
       JOIN "PartnerOrganization" org ON org.id=o."organizationId"
     WHERE o."availabilityStatus"=ANY(${[...preparableAvailabilityStatuses]}::"OpportunityAvailabilityStatus"[])
       AND o."opensAt">${now.toISOString()}::timestamp AND o."opensAt"<${upper}::timestamp
       AND ${activeProgram}
       AND (o.deadline IS NULL OR o."opensAt"<=o.deadline)
   ORDER BY priority ASC, date ASC NULLS LAST, kind ASC, source ASC`;
}
