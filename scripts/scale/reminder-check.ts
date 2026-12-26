// Synthetic inputs only. Exercises the persistence stage inside a transaction
// that always rolls back. No workflow runner, email client or delivery import.
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  persistStudentReminders,
  reminderProfilesWithHistory,
  type ReminderInput,
} from "@/lib/jobs/student-reminder-batches";
import {
  buildStudentReminderCandidates,
  watchSnapshot,
} from "@/lib/notifications/student-reminder-rules";
import { savedDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { defaultStudentNotificationPreferenceValues } from "@/lib/student/notification-preference-validation";
import { requireMatchLab } from "./match-lab";

type Tx = Prisma.TransactionClient;
const now = new Date("2027-02-01T12:00:00Z");
const studentProfileId = "local-reminder-profile";
const userId = "local-reminder-user";
const preference = {
  ...defaultStudentNotificationPreferenceValues,
  discoveryAlertsEnabled: true,
};
const input: ReminderInput = {
  studentProfileId,
  userId,
  now,
  preference,
  discovery: {
    type: "DISCOVERY_MATCH",
    title: "Synthetic",
    body: "Fresh",
    actionUrl: "/dashboard/student/opportunities/lab-100",
    opportunityId: "lab-100",
    deduplicationKey: "discovery-v1:local-reminder-user:2027-02-01",
    applicationId: null,
    applicationTaskId: null,
  },
};
const fixture = "local-reminder-";
async function create(tx: Tx) {
  await tx.user.create({
    data: {
      id: userId,
      clerkUserId: userId,
      email: "reminder@example.invalid",
    },
  });
  await tx.studentProfile.create({ data: { id: studentProfileId, userId } });
  await tx.$executeRaw`
  INSERT INTO "Opportunity"(id,"organizationId",title,type,status,"verificationStatus","paidStatus","opensAt",deadline,"updatedAt")
    SELECT ${fixture}||i, CASE WHEN i=179 THEN 'host-41' ELSE 'host-1' END,
      'Synthetic '||i,'RESEARCH','PUBLISHED','VERIFIED','Free',
      CASE WHEN i%3=1 THEN timestamp '2027-02-02 00:00:00'
           WHEN i%3=2 THEN timestamp '2027-02-01 00:00:00' END,
      CASE WHEN i%4=0 THEN timestamp '2027-02-01 17:00:00' ELSE timestamp '2027-02-02 00:00:00' END,now()
    FROM generate_series(1,180) i`;
  await tx.$executeRaw`
  INSERT INTO "SavedOpportunity"(id,"studentProfileId","opportunityId","watchSnapshot","followReopening","dismissedAt","updatedAt")
    SELECT ${fixture}||i,${studentProfileId},${fixture}||i,'v1|SCHEDULED|OPEN|0|0|Paid',i%2=0,
       CASE WHEN i=180 THEN now() END,now()
    FROM generate_series(1,180) i`;
  await tx.$executeRaw`
  INSERT INTO "Application"(id,"studentProfileId","opportunityId",status,"targetDeadline","updatedAt")
    SELECT ${fixture}||i,${studentProfileId},${fixture}||i,
      (CASE WHEN i=1 THEN 'INTERVIEW' WHEN i=129 THEN 'WITHDRAWN' ELSE 'DRAFT' END)::"ApplicationStatus",
      timestamp '2027-02-04 00:00:00',now()
    FROM generate_series(1,130) i`;
  await tx.opportunity.updateMany({
    where: { id: { in: [fixture + "2", fixture + "145"] } },
    data: { endsAt: new Date("2027-01-31T23:59:59.999Z") },
  });
  await tx.interviewRequest.create({
    data: {
      id: "reminder-interview",
      status: "SCHEDULED",
      applicationId: fixture + "1",
    },
  });
  await tx.proposedInterviewSlot.create({
    data: {
      id: "reminder-slot",
      interviewRequestId: "reminder-interview",
      startsAt: new Date("2027-02-03T02:00Z"),
      endsAt: new Date("2027-02-03T03:00Z"),
    },
  });
  await tx.interviewRequest.update({
    where: { id: "reminder-interview" },
    data: { selectedSlotId: "reminder-slot" },
  });
  await tx.$executeRaw`
  INSERT INTO "ApplicationChecklistItem"(id,"applicationId",label,type,"linkedEntityType","dueAt","updatedAt")
    SELECT 'reminder-task-'||i,${fixture + "1"},'private '||i,'SEND_FOLLOW_UP',
       CASE WHEN i%2=0 THEN 'INTERVIEW' END, date '2027-02-01',now()
    FROM generate_series(1,132) i`;
  await tx.applicationTask.createMany({
    data: [
      {
        id: "zz-prepare",
        applicationId: fixture + "1",
        title: "private prep",
        type: "PREPARE_FOR_INTERVIEW",
        dueAt: new Date("2027-02-02"),
      },
      {
        id: "rec",
        applicationId: fixture + "2",
        title: "private rec",
        type: "REQUEST_RECOMMENDATION",
        dueAt: new Date("2027-02-04"),
      },
      {
        id: "late",
        applicationId: fixture + "3",
        title: "private overdue",
        dueAt: new Date("2027-01-30"),
      },
      {
        id: "skip",
        applicationId: fixture + "4",
        title: "private skipped",
        status: "SKIPPED",
        dueAt: new Date("2027-01-30"),
      },
    ],
  });
}

async function reference(tx: Tx) {
  // This lab fixture has 130 applications, 180 saves, one meeting and at
  // most 133 tasks per application. Reconstruct the previous single rule call.
  const profile = await tx.studentProfile.findUniqueOrThrow({
    where: { id: studentProfileId },
    select: {
      applications: {
        where: { status: { not: "WITHDRAWN" } },
        take: 130,
        select: {
          id: true,
          status: true,
          targetDeadline: true,
          opportunity: {
            select: {
              id: true,
              title: true,
              deadline: true,
              endsAt: true,
              opensAt: true,
              availabilityStatus: true,
            },
          },
          tasks: {
            take: 140,
            where: { status: { notIn: ["COMPLETE", "SKIPPED"] } },
            select: {
              id: true,
              dueAt: true,
              linkedEntityType: true,
              required: true,
              status: true,
              type: true,
            },
          },
          interviewRequests: {
            where: { status: "SCHEDULED" },
            take: 1,
            select: {
              id: true,
              status: true,
              scheduledAt: true,
              selectedSlot: { select: { startsAt: true } },
            },
          },
        },
      },
      savedOpportunities: {
        where: {
          dismissedAt: null,
          opportunity: savedDirectoryOpportunityWhere(),
        },
        take: 180,
        select: {
          watchSnapshot: true,
          followReopening: true,
          opportunity: {
            select: {
              id: true,
              title: true,
              deadline: true,
              endsAt: true,
              opensAt: true,
              availabilityStatus: true,
              status: true,
              verificationStatus: true,
              paidStatus: true,
            },
          },
        },
      },
    },
  });
  assert.equal(profile.applications.length, 129);
  assert.equal(profile.savedOpportunities.length, 178);
  const list = buildStudentReminderCandidates({
    ...profile,
    userId,
    preference,
    now,
    timezone: preference.timezone,
  });
  return {
    expected: [...list, input.discovery!],
    saves: profile.savedOpportunities,
  };
}
async function main() {
  const { size } = await requireMatchLab();
  assert(!process.env.STUDENT_REMINDER_EMAIL_ENABLED);
  const before = await prisma.notification.count();
  const rollback = new Error("Synthetic reminder rollback");
  const report: Record<string, unknown> = { size };
  try {
    await prisma.$transaction(
      async (tx) => {
        await create(tx);
        assert.deepEqual(
          await reminderProfilesWithHistory([studentProfileId, "missing"], tx),
          new Set([studentProfileId]),
        );
        await assert.rejects(
          persistStudentReminders(tx, { ...input, userId: "wrong-user" }),
          /account changed/,
        );
        const { expected } = await reference(tx);
        assert(
          !expected.some(
            ({ applicationTaskId }) => applicationTaskId === "zz-prepare",
          ),
        );
        const start = performance.now();
        const first = await persistStudentReminders(tx, input);
        report.firstMs = performance.now() - start;
        assert.deepEqual(first, { created: expected.length, deduped: 0 });
        report.created = first.created;
        const committed = await tx.notification.findMany({
          where: { userId },
          take: 1600,
          select: {
            type: true,
            title: true,
            body: true,
            actionUrl: true,
            deduplicationKey: true,
            opportunityId: true,
            applicationId: true,
            applicationTaskId: true,
            emailedAt: true,
            dismissedAt: true,
          },
        });
        const sort = (
          a: { deduplicationKey: string | null },
          b: { deduplicationKey: string | null },
        ) => (a.deduplicationKey ?? "").localeCompare(b.deduplicationKey ?? "");
        assert.deepEqual(
          committed.sort(sort),
          expected
            .map((row) => ({ ...row, emailedAt: null, dismissedAt: null }))
            .sort(sort),
        );
        const current = await reference(tx);
        assert(
          current.saves.every(
            (row) => row.watchSnapshot === watchSnapshot(row.opportunity, now),
          ),
        );
        const repeated = await persistStudentReminders(tx, input);
        assert.deepEqual(repeated, {
          created: 0,
          deduped: current.expected.length,
        });
        report.repeated = repeated;
        await tx.opportunity.updateMany({
          where: { id: { startsWith: fixture } },
          data: { paidStatus: "Paid" },
        });
        const disabled = await persistStudentReminders(tx, {
          ...input,
          preference: {
            ...preference,
            inAppEnabled: false,
            emailEnabled: false,
          },
        });
        assert.deepEqual(disabled, { created: 0, deduped: 0 });
        const after = await reference(tx);
        assert(
          after.saves.every(
            (row) => row.watchSnapshot === watchSnapshot(row.opportunity, now),
          ),
        );
        assert.equal(
          await tx.savedOpportunity.count({
            where: {
              studentProfileId,
              watchSnapshot: "v1|SCHEDULED|OPEN|0|0|Paid",
            },
          }),
          2,
        );
        assert.equal(
          await tx.notification.count({ where: { userId } }),
          expected.length,
        );
        throw rollback;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.notification.count(), before);
  assert.equal(await prisma.user.count({ where: { id: userId } }), 0);
  assert.equal(await prisma.opportunity.count(), size);
  console.log(JSON.stringify({ ...report, rolledBack: true }));
}
main().finally(() => prisma.$disconnect());
