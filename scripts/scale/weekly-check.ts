// No notifications, job runner or account provider. The test rolls back all
// temporary users, opportunities, applications, tasks, interviews and saves.
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { readWeeklyPlanItems } from "@/lib/student/weekly-plan";
import { requireMatchLab } from "./match-lab";
import { weeklyCursorSql } from "@/lib/student/weekly-plan-query";

type Tx = Prisma.TransactionClient;
const timezone = "America/Chicago";
const now = new Date("2027-02-01T01:00:00Z");
const owner = "weekly-owner",
  foreign = "weekly-other",
  large = "weekly-large";
const people = [owner, foreign, large];

async function createExamples(tx: Tx) {
  await tx.user.createMany({
    data: people.map((id) => ({
      id,
      clerkUserId: id,
      email: id + "@example.invalid",
    })),
  });
  await tx.studentProfile.createMany({
    data: people.map((id) => ({ id, userId: id })),
  });
  const opensAt = new Date("2027-02-01T01:30:00Z");
  const deadline = new Date("2027-02-01T02:00:00Z");
  function entry(
    id: string,
    extra: Partial<Prisma.OpportunityCreateManyInput> = {},
  ): Prisma.OpportunityCreateManyInput {
    return {
      id,
      organizationId: "host-1",
      title: id,
      type: "RESEARCH",
      status: "PUBLISHED",
      verificationStatus: "VERIFIED",
      ...extra,
    };
  }
  const privateSource = {
    visibility: "STUDENT_PRIVATE",
    sourceType: "STUDENT_ADDED",
    status: "DRAFT",
    verificationStatus: "NEEDS_REVIEW",
    organizationId: "host-113",
    studentOrganizationName: "My practice",
    deadline: new Date("2027-02-03"),
  } as const;
  await tx.opportunity.createMany({
    data: [
      entry("both", {
        opensAt,
        deadline,
        endsAt: new Date("2027-02-01T00:00:00Z"),
      }),
      entry("confirm"),
      entry("interview", { deadline }),
      entry("withdrawn", { opensAt, deadline }),
      entry("saved", { opensAt }),
      entry("dismissed", { opensAt }),
      entry("private", {
        ...privateSource,
        studentOwnerProfileId: owner,
        endsAt: new Date("2027-01-31T23:59:59.999Z"),
      }),
      entry("other-private", {
        ...privateSource,
        studentOwnerProfileId: foreign,
      }),
      entry("other-account", { opensAt, deadline }),
      entry("unverified", { organizationId: "host-41", opensAt }),
      entry("placeholder", { organizationId: "host-113", opensAt }),
      entry("unknown", { opensAt, verificationStatus: "NEEDS_REVIEW" }),
      entry("closed", { opensAt, availabilityStatus: "CLOSED" }),
      entry("impossible", { opensAt, deadline: now }),
      entry("ended", {
        opensAt,
        deadline,
        endsAt: new Date("2027-01-31T23:59:59.999Z"),
      }),
      entry("day-eight", { opensAt: new Date("2027-02-08T06:00:00Z") }),
      entry("day-seven", { opensAt: new Date("2027-02-08T05:59:59Z") }),
      entry("expired", { deadline: new Date("2027-02-01T00:59:00Z") }),
    ],
  });
  await tx.application.createMany({
    data: [
      {
        id: "a",
        studentProfileId: owner,
        opportunityId: "both",
        targetDeadline: new Date("2027-02-02"),
      },
      { id: "b", studentProfileId: owner, opportunityId: "confirm" },
      {
        id: "c",
        studentProfileId: owner,
        opportunityId: "interview",
        status: "INTERVIEW",
      },
      {
        id: "d",
        studentProfileId: owner,
        opportunityId: "withdrawn",
        status: "WITHDRAWN",
      },
      { id: "e", studentProfileId: owner, opportunityId: "private" },
      { id: "f", studentProfileId: owner, opportunityId: "other-private" },
      { id: "g", studentProfileId: foreign, opportunityId: "other-account" },
      { id: "h", studentProfileId: owner, opportunityId: "expired" },
      { id: "i", studentProfileId: owner, opportunityId: "ended" },
    ],
  });
  await tx.savedOpportunity.createMany({
    data: [
      "both",
      "saved",
      "dismissed",
      "unverified",
      "placeholder",
      "unknown",
      "closed",
      "impossible",
      "ended",
      "day-eight",
      "day-seven",
    ].map((id) => ({
      id,
      opportunityId: id,
      studentProfileId: owner,
      dismissedAt: id === "dismissed" ? now : null,
    })),
  });
  const dueAt = new Date("2027-01-30");
  await tx.applicationTask.createMany({
    data: [
      { id: "overdue", applicationId: "a", title: "private text", dueAt },
      {
        id: "blocked",
        applicationId: "a",
        title: "missing required task",
        type: "CONFIRM_EXTERNAL_SUBMISSION",
      },
      {
        id: "confirm",
        applicationId: "b",
        title: "confirm",
        type: "CONFIRM_EXTERNAL_SUBMISSION",
      },
      {
        id: "complete",
        applicationId: "b",
        title: "complete",
        status: "COMPLETE",
        dueAt,
      },
      {
        id: "skipped",
        applicationId: "b",
        title: "skipped",
        status: "SKIPPED",
        dueAt,
      },
      {
        id: "optional",
        applicationId: "b",
        title: "optional",
        required: false,
      },
      {
        id: "invalid",
        applicationId: "c",
        title: "wrong stage",
        type: "PREPARE_ESSAY",
        dueAt,
      },
      {
        id: "interview",
        applicationId: "c",
        title: "upcoming",
        type: "PREPARE_FOR_INTERVIEW",
        required: false,
        dueAt: new Date("2027-02-01"),
      },
      { id: "withdrawn", applicationId: "d", title: "withdrawn", dueAt },
      { id: "other", applicationId: "g", title: "foreign", dueAt },
    ],
  });
  await tx.interviewRequest.createMany({
    data: [
      {
        id: "in-person",
        applicationId: "c",
        status: "SCHEDULED",
        scheduledAt: new Date("2027-02-02T00:00:00Z"),
      },
      { id: "fallback", applicationId: "c", status: "SCHEDULED" },
      { id: "mismatch", applicationId: "c", status: "SCHEDULED" },
      {
        id: "canceled",
        applicationId: "c",
        status: "CANCELED",
        scheduledAt: deadline,
      },
      { id: "other", applicationId: "g", status: "SCHEDULED" },
    ],
  });
  await tx.proposedInterviewSlot.createMany({
    data: [
      {
        id: "valid",
        interviewRequestId: "fallback",
        startsAt: new Date("2027-02-03T08:00:00Z"),
        endsAt: new Date("2027-02-03T09:00:00Z"),
      },
      {
        id: "invalid",
        interviewRequestId: "other",
        startsAt: new Date("2027-02-03T10:00:00Z"),
        endsAt: new Date("2027-02-03T11:00:00Z"),
      },
    ],
  });
  for (const [id, selectedSlotId] of [
    ["fallback", "valid"],
    ["mismatch", "invalid"],
  ]) {
    await tx.interviewRequest.update({
      where: { id },
      data: { selectedSlotId },
    });
  }
  const items = await readWeeklyPlanItems(tx, {
    now,
    studentProfileId: owner,
    timezone,
  });
  assert.deepEqual(
    items.map((row) => row.key.split(":").slice(0, 2).join(":")),
    [
      "task-overdue:overdue",
      "application-deadline:a",
      "application-deadline:e",
      "task-due:interview",
      "target-deadline:a",
      "confirmation:confirm",
      "interview:in-person",
      "interview:fallback",
      "opening:both",
      "opening:saved",
      "opening:day-seven",
    ],
  );
  assert(
    items[1].detail.includes(
      "Due today, Jan 31, 2027, 8:00 PM (America/Chicago)",
    ),
  );
  assert(items[2].detail.includes("My practice"));
  assert(!JSON.stringify(items).includes("private text"));
  assert.deepEqual(
    await readWeeklyPlanItems(tx, {
      now,
      studentProfileId: "weekly-none",
      timezone,
    }),
    [],
  );
  return items.length;
}

async function largeHistory(tx: Tx, count: number) {
  // At the cutoff there are 160 equally old tasks. The reference checks
  // title order over the entire tied group, including later cursor batches.
  await tx.$executeRaw`
    INSERT INTO "Application"(id,"studentProfileId","opportunityId","updatedAt")
    SELECT 'week-app-'||i,${large},'lab-'||i,now() FROM generate_series(1,${count}::int) i`;
  await tx.$executeRaw`
    INSERT INTO "SavedOpportunity"(id,"studentProfileId","opportunityId","updatedAt")
    SELECT 'week-save-'||i,${large},'lab-'||i,now() FROM generate_series(1,${count}::int) i`;
  await tx.$executeRaw`
    INSERT INTO "InterviewRequest"(id,"applicationId",status,"scheduledAt","updatedAt")
    SELECT 'week-meet-'||i,'week-app-'||i,'SCHEDULED','2027-02-02 04:00:00',now()
      FROM generate_series(1,${count}::int) i`;
  await tx.$executeRaw`
    INSERT INTO "ApplicationChecklistItem"(id,"applicationId",label,"dueAt","updatedAt")
    SELECT 'week-task-'||i,'week-app-'||i,'private',
      CASE WHEN i<=160 THEN date '2027-01-01' ELSE date '2027-02-02' END,now()
      FROM generate_series(1,${count}::int) i`;
  const reference = await tx.$queryRaw<{ title: string; id: string }[]>`
    SELECT o.title,'week-task-'||i AS id FROM generate_series(1,160) i
      JOIN "Opportunity" o ON o.id='lab-'||i ORDER BY 2 LIMIT 160`;
  assert.equal(reference.length, 160);
  reference.sort((a, b) => a.title.localeCompare(b.title));
  const expected = reference.slice(0, 12).map((row) => row.id);
  const [explain] = await tx.$queryRaw<
    {
      "QUERY PLAN": [
        {
          "Execution Time": number;
          Plan: { "Shared Hit Blocks": number; "Shared Read Blocks": number };
        },
      ];
    }[]
  >(
    Prisma.sql`EXPLAIN(ANALYZE,BUFFERS,FORMAT JSON) ${weeklyCursorSql(large, now, timezone)}`,
  );
  const plan = explain["QUERY PLAN"][0];
  const times: number[] = [];
  let batches = 0,
    maxRows = 0;
  const counted = new Proxy(tx, {
    get(target, key) {
      if (key !== "$queryRaw") return Reflect.get(target, key);
      return async (
        statement: Prisma.Sql | TemplateStringsArray,
        ...args: unknown[]
      ) => {
        const rows = await target.$queryRaw<unknown[]>(statement, ...args);
        batches++;
        maxRows = Math.max(maxRows, rows.length);
        assert(rows.length <= 32);
        return rows;
      };
    },
  });
  for (let i = 0; i < 6; i++) {
    const started = performance.now();
    const items = await readWeeklyPlanItems(counted, {
      studentProfileId: large,
      now,
      timezone,
    });
    const elapsed = performance.now() - started;
    assert.deepEqual(
      items.map((item) => item.key.split(":")[1]),
      expected,
    );
    if (i) times.push(elapsed);
  }
  assert.equal(maxRows, 32);
  assert.equal(batches, 6 * 6);
  times.sort((a, b) => a - b);
  return {
    perRelation: count,
    planMs: plan["Execution Time"],
    sharedHits: plan.Plan["Shared Hit Blocks"],
    sharedReads: plan.Plan["Shared Read Blocks"],
    batchesPerRead: batches / 6,
    maxRows,
    tied: 160,
    top: 12,
    medianMs: times[2],
    maxMs: times[4],
  };
}

async function main() {
  const { size } = await requireMatchLab();
  const rollback = new Error("Intentional rollback");
  const before = await prisma.application.count();
  const report: Record<string, unknown> = { size };
  try {
    await prisma.$transaction(
      async (tx) => {
        report.examples = await createExamples(tx);
        report.history = await largeHistory(tx, Math.min(size, 5000));
        throw rollback;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.application.count(), before);
  assert.equal(await prisma.opportunity.count(), size);
  assert.equal(await prisma.user.count({ where: { id: { in: people } } }), 0);
  console.log(JSON.stringify({ ...report, rolledBack: true }));
}
main().finally(() => prisma.$disconnect());
