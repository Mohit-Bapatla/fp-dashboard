import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { differenceInZonedCalendarDays } from "@/lib/notifications/reminder-schedule";
import {
  buildStudentReminderCandidates,
  watchSnapshot,
  type StudentReminderApplication,
  type StudentReminderCandidate,
  type StudentReminderSavedOpportunity,
} from "@/lib/notifications/student-reminder-rules";
import type { StudentNotificationPreferenceValues } from "@/lib/student/notification-preference-validation";

export type ReminderInput = {
  studentProfileId: string;
  userId: string;
  now: Date;
  preference: StudentNotificationPreferenceValues;
  discovery: StudentReminderCandidate | null;
};
type ReminderSource = StudentReminderSavedOpportunity["opportunity"] & {
  kind: 0 | 1 | 2;
  applicationId: string | null;
  applicationStatus: string | null;
  targetDeadline: Date | null;
  source: string | null;
  followReopening: boolean | null;
  watchSnapshot: string | null;
  eventDate: Date | null;
  taskType: string | null;
  taskStatus: string | null;
  linkedEntityType: string | null;
  required: boolean | null;
};
const batchSize = 128;
export const reminderProfilePageSize = 100;

// One membership probe per profile page. An empty account still participates
// in discovery, deferred email and digest checks without opening a cursor.
export async function reminderProfilesWithHistory(
  ids: string[],
  db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma,
) {
  if (!ids.length) return new Set<string>();
  if (ids.length > reminderProfilePageSize)
    throw new Error("Reminder page exceeds its bound.");
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT p.id FROM unnest(${ids}::text[]) AS p(id)
    WHERE EXISTS(SELECT 1 FROM "Application" a WHERE a."studentProfileId"=p.id AND a.status<>'WITHDRAWN')
       OR EXISTS(SELECT 1 FROM "SavedOpportunity" s WHERE s."studentProfileId"=p.id AND s."dismissedAt" IS NULL)`;
  return new Set(rows.map((row) => row.id));
}

export function reminderCursorSql(
  id: string,
  hasChannel: boolean,
  interviews: boolean,
) {
  // A saved record and application can describe the same opening or deadline.
  // Always pass the pair to the rules together. Applications have one row per
  // opportunity per student, as do saves. Never multiply tasks by interviews.
  return Prisma.sql`DECLARE student_reminders NO SCROLL CURSOR FOR
   WITH applications AS MATERIALIZED (
    SELECT a.id,a.status,a."targetDeadline",a."opportunityId"
    FROM "Application" a WHERE a."studentProfileId"=${id}
      AND a.status<>'WITHDRAWN' AND ${hasChannel}
   ), saves AS (
    SELECT s.id,s."opportunityId",s."watchSnapshot",s."followReopening"
    FROM "SavedOpportunity" s JOIN "Opportunity" o ON o.id=s."opportunityId"
      JOIN "PartnerOrganization" org ON org.id=o."organizationId"
    WHERE s."studentProfileId"=${id} AND s."dismissedAt" IS NULL
      AND o.visibility='PUBLIC_DIRECTORY' AND o.status IN ('PUBLISHED','CLOSED','ARCHIVED')
      AND o."verificationStatus" IN ('VERIFIED','ARCHIVED')
      AND org."verificationStatus"='VERIFIED' AND NOT org."isSystemPlaceholder"
   ), events AS (
    SELECT 0 AS kind,coalesce(a."opportunityId",s."opportunityId") AS opportunity,
      a.id AS "applicationId",a.status::text AS "applicationStatus",a."targetDeadline",
      s.id AS source,s."followReopening",s."watchSnapshot",
      NULL::timestamp AS "eventDate",NULL::text AS "taskType",NULL::text AS "taskStatus",
      NULL::text AS "linkedEntityType",NULL::boolean AS required
     FROM applications a FULL JOIN saves s ON s."opportunityId"=a."opportunityId"
    UNION ALL
    SELECT 1,a."opportunityId",a.id,a.status::text,NULL,i.id,NULL,NULL,
      coalesce(i."scheduledAt",slot."startsAt"),NULL,NULL,NULL,NULL
     FROM applications a JOIN "InterviewRequest" i ON i."applicationId"=a.id
      LEFT JOIN "ProposedInterviewSlot" slot ON slot.id=i."selectedSlotId" AND slot."interviewRequestId"=i.id
     WHERE ${interviews} AND i.status::text='SCHEDULED'
      AND coalesce(i."scheduledAt",slot."startsAt") IS NOT NULL
    UNION ALL
    SELECT 2,a."opportunityId",a.id,a.status::text,NULL,t.id,NULL,NULL,
      t."dueAt"::timestamp,t.type::text,t.status::text,t."linkedEntityType",t.required
     FROM applications a JOIN "ApplicationChecklistItem" t ON t."applicationId"=a.id
     WHERE t.status NOT IN ('COMPLETE','SKIPPED') AND t."dueAt" IS NOT NULL
   )
   SELECT e.*,o.id,o.title,o."availabilityStatus"::text AS "availabilityStatus",
    CASE WHEN o.visibility='PUBLIC_DIRECTORY' THEN o."endsAt" END AS "endsAt",
    o.deadline,o."opensAt",o."paidStatus",o.status::text AS status,
    o."verificationStatus"::text AS "verificationStatus"
   FROM events e JOIN "Opportunity" o ON o.id=e.opportunity
   WHERE o.visibility='PUBLIC_DIRECTORY' OR
     (o.visibility='STUDENT_PRIVATE' AND o."studentOwnerProfileId"=${id})
   ORDER BY e."applicationId" ASC NULLS LAST,e.kind ASC,e.source ASC`;
}

type SavedChange = { id: string; prior: string | null; next: string };
async function updateSnapshots(
  tx: Prisma.TransactionClient,
  id: string,
  changes: SavedChange[],
) {
  if (!changes.length) return;
  const records = changes.map(
    ({ id, prior, next }) =>
      Prisma.sql`(${id}::text,${prior}::text,${next}::text)`,
  );
  // Only advance the exact snapshot evaluated by this run. A concurrent
  // dismissal, re-save or more recent snapshot always wins.
  await tx.$executeRaw`UPDATE "SavedOpportunity" s SET "watchSnapshot"=v.after,
     "updatedAt"=(statement_timestamp() AT TIME ZONE 'UTC')
    FROM (VALUES ${Prisma.join(records)}) AS v(id,before,after)
    WHERE s.id=v.id AND s."studentProfileId"=${id} AND s."dismissedAt" IS NULL
      AND s."watchSnapshot" IS NOT DISTINCT FROM v.before`;
}

type InterviewState = { applicationId: string | null; tomorrow: boolean };
function forRules(
  rows: ReminderSource[],
  state: InterviewState,
  input: ReminderInput,
) {
  const applications: StudentReminderApplication[] = [];
  const savedOpportunities: StudentReminderSavedOpportunity[] = [];
  const changes: SavedChange[] = [];
  const { now, preference } = input;
  for (const row of rows) {
    if (row.applicationId !== state.applicationId) {
      state.applicationId = row.applicationId;
      state.tomorrow = false;
    }
    const opportunity = {
      id: row.id,
      title: row.title,
      availabilityStatus: row.availabilityStatus,
      deadline: row.kind === 0 ? row.deadline : null,
      endsAt: row.endsAt,
      opensAt: row.kind === 0 ? row.opensAt : null,
      paidStatus: row.paidStatus,
      status: row.status,
      verificationStatus: row.verificationStatus,
    };
    if (row.kind === 0 && row.source !== null) {
      savedOpportunities.push({
        opportunity,
        followReopening: !!row.followReopening,
        watchSnapshot: row.watchSnapshot,
      });
      const next = watchSnapshot(opportunity, now);
      if (next !== row.watchSnapshot)
        changes.push({ id: row.source, prior: row.watchSnapshot, next });
    }
    if (row.applicationId === null || row.applicationStatus === null) continue;
    const application: StudentReminderApplication = {
      id: row.applicationId,
      status: row.applicationStatus,
      opportunity,
      targetDeadline: row.targetDeadline,
      tasks: [],
    };
    if (row.kind === 1 && row.source !== null && row.eventDate) {
      application.interviewRequests = [
        {
          id: row.source,
          status: "SCHEDULED",
          scheduledAt: row.eventDate,
          selectedSlot: null,
        },
      ];
      if (
        differenceInZonedCalendarDays(
          row.eventDate,
          now,
          preference.timezone,
        ) === 1
      )
        state.tomorrow = true;
    }
    if (
      row.kind === 2 &&
      row.source !== null &&
      row.taskType &&
      row.taskStatus
    ) {
      // The cursor orders meetings before tasks within each application.
      // Keep only the flag across a fetch boundary, never the meeting history.
      application.hasScheduledInterviewTomorrow = state.tomorrow;
      application.tasks = [
        {
          id: row.source,
          type: row.taskType,
          required: !!row.required,
          status: row.taskStatus,
          linkedEntityType: row.linkedEntityType,
          dueAt: row.eventDate,
        },
      ];
    }
    applications.push(application);
  }
  return { applications, savedOpportunities, changes };
}

export async function persistStudentReminders(
  tx: Prisma.TransactionClient,
  input: ReminderInput,
) {
  const { studentProfileId, userId, preference, now, discovery } = input;
  const hasChannel = preference.inAppEnabled || preference.emailEnabled;
  const totals = { created: 0, deduped: 0 };
  const [owner] = await tx.$queryRaw<
    { id: string }[]
  >`SELECT id FROM "StudentProfile"
   WHERE id=${studentProfileId} AND "userId"=${userId} FOR SHARE`;
  if (!owner) throw new Error("Reminder account changed.");
  const state: InterviewState = { applicationId: null, tomorrow: false };
  await tx.$executeRaw(
    reminderCursorSql(
      studentProfileId,
      hasChannel,
      preference.interviewReminderEnabled,
    ),
  );
  // Every notification and its associated snapshot commit together before
  // weekly planning or any delivery is attempted. No external IO in this loop.
  for (;;) {
    const rows = await tx.$queryRaw<
      ReminderSource[]
    >`FETCH FORWARD 128 FROM student_reminders`;
    const { applications, savedOpportunities, changes } = forRules(
      rows,
      state,
      input,
    );
    const candidates = hasChannel
      ? buildStudentReminderCandidates({
          applications,
          savedOpportunities,
          now,
          userId,
          preference,
          timezone: preference.timezone,
        })
      : [];
    if (hasChannel && discovery && rows.length < batchSize)
      candidates.push(discovery);
    if (candidates.length) {
      const logged = await tx.notification.createMany({
        data: candidates.map((candidate) => ({
          ...candidate,
          userId,
          dismissedAt: preference.inAppEnabled ? null : now,
        })),
        skipDuplicates: true,
      });
      totals.created += logged.count;
      totals.deduped += candidates.length - logged.count;
    }
    await updateSnapshots(tx, studentProfileId, changes);
    if (rows.length < batchSize) break;
  }
  await tx.$executeRaw`CLOSE student_reminders`;
  return totals;
}
export async function storeStudentReminders(input: ReminderInput) {
  return prisma.$transaction((tx) => persistStudentReminders(tx, input), {
    timeout: 30000,
  });
}
