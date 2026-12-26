// Synthetic data only. Compare full reference ordering to each bounded owner page
// in one transaction and roll back even on success.
import assert from "node:assert/strict";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  readCommentWindows,
  type CommentCursor,
} from "@/lib/comments/comment-window";
import type { RecordCommentVisibility } from "@/generated/prisma/enums";
import {
  getApplicationTaskProgress,
  getApplicationNextAction,
  filterApplicationTasks,
  groupApplicationTasks,
  taskCompletionFilters,
  taskDueFilters,
  type TaskFilterInput,
} from "@/lib/student/application-tasks";
import {
  readTaskSummaries,
  dashboardUrgentTasks,
  applicationDerivedFields,
} from "@/lib/student/task-summary";
import { readStudentTaskPage } from "@/lib/student/task-page";
import { readWorkspaceOptions } from "@/lib/student/workspace-options";
import { requireMatchLab } from "./match-lab";

type Tx = Prisma.TransactionClient;
const prefix = "local-workspace-";
const studentProfileId = prefix + "owner";
const other = prefix + "other";
const first = prefix + "app-01";
const now = new Date("2027-03-15T03:30:00Z");
const timezone = "America/Chicago";
const report = {
  pages: 0,
  comparisons: 0,
  options: 0,
  summaries: 0,
  commentPages: 0,
};

async function populate(tx: Tx) {
  for (const id of [studentProfileId, other]) {
    await tx.user.create({
      data: { id, clerkUserId: id, email: id + "@example.invalid" },
    });
    await tx.studentProfile.create({ data: { id, userId: id } });
  }
  await tx.$executeRaw`INSERT INTO "Opportunity"(id,"organizationId",title,type,"updatedAt",visibility,"studentOwnerProfileId")
    SELECT ${prefix}||i,'host-1', CASE WHEN i=45 THEN 'literal %_ clinic' ELSE 'Study '||i END,
      'RESEARCH',now(),(CASE WHEN i>63 THEN 'STUDENT_PRIVATE' ELSE 'PUBLIC_DIRECTORY' END)::"OpportunityVisibility",
      CASE WHEN i=64 THEN ${studentProfileId} WHEN i=65 THEN ${other} END
    FROM generate_series(1,65) i`;
  await tx.$executeRaw`INSERT INTO "Resume"(id,"studentProfileId","fileName","updatedAt","parsedText")
    SELECT ${prefix}||'resume-'||lpad(i::text,2,'0'),CASE WHEN i=65 THEN ${other} ELSE ${studentProfileId} END,
      CASE WHEN i=45 THEN 'literal %_.pdf' ELSE 'File '||i||'.pdf' END, now(),'Sensitive document text'
      FROM generate_series(1,65) i`;
  await tx.$executeRaw`INSERT INTO "Application"(id,"studentProfileId","opportunityId","lastActivityAt","updatedAt","privateNotes")
    SELECT ${prefix}||'app-'||lpad(i::text,2,'0'),${studentProfileId},${prefix}||i,now(),now(),'Private notes'
      FROM generate_series(1,65) i`;
  await tx.application.create({
    data: { id: other, studentProfileId: other, opportunityId: prefix + "1" },
  });
  await tx.$executeRaw`INSERT INTO "ApplicationChecklistItem"(id,"applicationId",label,"dueAt",status,type,required,"sortOrder","createdAt","completedAt","updatedAt","taskKey")
    SELECT ${prefix}||'task-'||i, CASE WHEN i<=168 THEN ${first} WHEN i=250 THEN ${other} WHEN i=251 THEN ${prefix}||'app-65' ELSE ${prefix}||'app-'||lpad((2+i%63)::text,2,'0') END,
      'Task '||lpad(i::text,3,'0'),
      (array[date '2027-03-13',date '2027-03-14',date '2027-03-15',date '2027-03-21',date '2027-03-22',NULL])[1+i%6],
      (array['NOT_STARTED','IN_PROGRESS','BLOCKED','SKIPPED','COMPLETE'])[1+i%5]::"ApplicationTaskStatus",
      (array['CUSTOM','REQUEST_RECOMMENDATION','SUBMIT_INTERNAL_APPLICATION','PREPARE_FOR_INTERVIEW'])[1+i%4]::"ApplicationTaskType",
      i%3<>1,i%2,now(), CASE WHEN i%5=4 THEN timestamp '2027-03-09 00:00:00' + i*interval '1 hour' END,
      timestamp '2027-03-14 00:00:00',CASE WHEN i%2=0 THEN 'key'||i END
      FROM generate_series(1,251) i`;
}
async function checkOptions(tx: Tx) {
  for (const kind of ["resume", "application"] as const) {
    const base = prefix + (kind === "resume" ? "resume-" : "app-");
    const selected = base + "64";
    const ids: string[] = [];
    for (let page = 1; page <= 4; page++) {
      const options = await readWorkspaceOptions(
        studentProfileId,
        { kind, page, search: "" },
        selected,
        tx,
      );
      assert.equal(options.selected?.id, selected);
      assert.equal(options.hasNext, page < 4);
      assert(options.items.length <= 20);
      assert(!JSON.stringify(options).match(/Private notes|Sensitive/));
      ids.push(...options.items.map((item) => item.id));
      report.options++;
    }
    assert.deepEqual(
      ids,
      Array.from(
        { length: 64 },
        (_, i) => base + String(i + 1).padStart(2, "0"),
      ),
    );
    const literal = await readWorkspaceOptions(
      studentProfileId,
      { kind, page: 1, search: "%_" },
      base + "65",
      tx,
    );
    assert.equal(literal.selected, null);
    assert.deepEqual(
      literal.items.map((item) => item.id),
      [base + "45"],
    );
  }
}
async function checkTasks(tx: Tx) {
  const all = await tx.applicationTask.findMany({
    where: {
      application: { studentProfileId, id: { not: prefix + "app-65" } },
    },
    take: 300,
    orderBy: { id: "asc" },
  });
  assert.equal(all.length, 249);
  const targets = Array.from({ length: 64 }, (_, i) => ({
    id: prefix + "app-" + String(i + 1).padStart(2, "0"),
    opportunityId: prefix + (i + 1),
    canSubmit: true,
    completionPercent: 65,
  }));
  for (const mode of ["display", "progress", "mutation"] as const) {
    for (const canSubmit of [true, false]) {
      for (let from = 0; from < targets.length; from += 20) {
        const applications = targets
          .slice(from, from + 20)
          .map((app) => ({ ...app, canSubmit }));
        const result = await readTaskSummaries(
          { studentProfileId, applications, mode, now, timezone },
          tx,
        );
        assert.equal(result.size, applications.length);
        for (const app of applications) {
          const tasks = all.filter((row) => row.applicationId === app.id);
          const summary = result.get(app.id)!;
          assert.deepEqual(
            summary.progress,
            getApplicationTaskProgress(tasks, app.completionPercent),
          );
          assert.equal(
            summary.hasStructuredPlan,
            tasks.some((row) => !!row.taskKey),
          );
          const action =
            mode === "progress"
              ? null
              : getApplicationNextAction(
                  tasks,
                  {
                    applicationId: app.id,
                    opportunityId: app.opportunityId,
                    canSubmit,
                  },
                  now,
                  timezone,
                );
          assert.equal(summary.nextAction?.task.id, action?.task.id);
          assert.equal(summary.nextAction?.whyItMatters, action?.whyItMatters);
          assert.equal(summary.nextAction?.href, action?.href);
          report.summaries++;
        }
      }
    }
  }
  const ids = targets.slice(0, 12).map((target) => target.id);
  const dashboard = await dashboardUrgentTasks(studentProfileId, ids, tx);
  const expected = Object.values(
    groupApplicationTasks(
      all.filter(
        (item) =>
          ids.includes(item.applicationId) &&
          item.status !== "COMPLETE" &&
          item.status !== "SKIPPED",
      ),
      now,
      timezone,
    ),
  )
    .flat()
    .slice(0, 5);
  assert.deepEqual(
    dashboard.map((row) => row.id),
    expected.map((row) => row.id),
  );
  const invalid = [other, prefix + "app-65"].map((id) => ({
    ...targets[0],
    id,
  }));
  const foreign = await readTaskSummaries(
    { studentProfileId, applications: invalid, now, timezone },
    tx,
  );
  assert.equal(foreign.size, 0);
  assert.deepEqual(
    await dashboardUrgentTasks(
      studentProfileId,
      invalid.map((app) => app.id),
      tx,
    ),
    [],
  );
  await assert.rejects(
    applicationDerivedFields(tx, studentProfileId, invalid[0], now),
    /ownership changed/,
  );
  const stored = await applicationDerivedFields(
    tx,
    studentProfileId,
    targets[0],
    now,
  );
  const firstTasks = all.filter((task) => task.applicationId === first);
  assert.deepEqual(stored, {
    completionPercent: getApplicationTaskProgress(firstTasks).percent,
    nextAction:
      getApplicationNextAction(
        firstTasks,
        {
          applicationId: first,
          opportunityId: targets[0].opportunityId,
          canSubmit: true,
        },
        now,
      )?.task.title ?? null,
  });
  const check = async (filters: TaskFilterInput) => {
    const matched = filterApplicationTasks(all, filters, now, timezone);
    const ordered = Object.values(
      groupApplicationTasks(matched, now, timezone),
    ).flat();
    const ids: string[] = [];
    const pages = Math.max(1, Math.ceil(ordered.length / 20));
    for (let page = 1; page <= pages; page++) {
      const result = await readStudentTaskPage(
        { studentProfileId, filters, now, timezone, page },
        tx,
      );
      assert.equal(result.totalTasks, all.length);
      assert.equal(result.totalCount, ordered.length);
      assert.equal(result.page, page);
      assert.equal(result.totalPages, pages);
      assert(result.visible <= 20);
      ids.push(
        ...Object.values(result.groups)
          .flat()
          .map((item) => item.id),
      );
      report.pages++;
    }
    assert.deepEqual(
      ids,
      ordered.map((item) => item.id),
    );
    report.comparisons++;
  };
  for (const due of taskDueFilters)
    for (const completion of taskCompletionFilters)
      await check({ due, completion });
  await check({ applicationId: first });
  await check({ applicationId: other });
  await check({ type: "CUSTOM", completion: "BLOCKED" });
  await check({ type: "REQUEST_RECOMMENDATION", due: "THIS_WEEK" });
  const rows = Object.values(
    groupApplicationTasks(
      all.filter((item) => item.applicationId === first),
      now,
      timezone,
    ),
  ).flat();
  for (const offset of [0, 19, 20, 47, 167]) {
    const target = rows[offset].id;
    const result = await readStudentTaskPage(
      {
        studentProfileId,
        now,
        timezone,
        workspace: { applicationId: first, target },
        page: 1,
      },
      tx,
    );
    assert.equal(result.page, 1 + Math.floor(offset / 20));
    assert.equal(Object.values(result.groups).flat()[offset % 20].id, target);
  }
  const denied = await readStudentTaskPage(
    {
      studentProfileId,
      now,
      timezone,
      workspace: { applicationId: other, target: prefix + "task-250" },
      page: 1,
    },
    tx,
  );
  assert.equal(denied.totalTasks, 0);
  const last = await readStudentTaskPage(
    {
      studentProfileId,
      now,
      timezone,
      workspace: { applicationId: first, target: prefix + "task-250" },
      page: 9999,
    },
    tx,
  );
  assert.equal(last.page, last.totalPages);
  assert.equal(last.totalTasks, 168);
}

async function checkComments(tx: Tx) {
  await tx.user.update({
    where: { id: studentProfileId },
    data: { firstName: "Synthetic", lastName: "Author" },
  });
  const audience: RecordCommentVisibility[] = [
    "STUDENT_VISIBLE",
    "PARTNER_VISIBLE",
    "INTERNAL",
  ];
  const all = Array.from({ length: 35 }, (_, i) => ({
    id: prefix + "comment-" + String(i + 1).padStart(2, "0"),
    authorId: studentProfileId,
    visibility: audience[i % 3],
    body: "Item " + i,
    entityType: "APPLICATION" as const,
    entityId: first,
    createdAt: now,
  }));
  await tx.recordComment.createMany({
    data: [
      ...all,
      { ...all[0], id: prefix + "quiet", authorId: null, entityId: other },
      { ...all[0], id: prefix + "wrong-type", entityType: "OUTREACH_TASK" },
    ],
  });
  for (const count of [1, 2, 3]) {
    const canView = audience.slice(0, count);
    const expected = all
      .filter((row) => canView.includes(row.visibility))
      .map((row) => row.id);
    const access = new Map([[first, { canView }]]);
    const pages = await readCommentWindows(
      "APPLICATION",
      new Map([...access, [other, { canView }]]),
      undefined,
      tx,
    );
    assert.equal(pages.get(other)?.comments.length, 1);
    assert.equal(pages.get(other)?.comments[0].authorName, "Former user");
    let page = pages.get(first)!;
    const actual: string[] = [];
    for (;;) {
      assert(page.comments.length <= 8);
      assert(
        page.comments.every(
          (comment) => comment.authorName === "Synthetic Author",
        ),
      );
      assert(!JSON.stringify(page).includes("@example.invalid"));
      actual.unshift(...page.comments.map((row) => row.id));
      report.commentPages++;
      if (!page.hasOlder) break;
      const anchor = page.comments[0];
      const cursor: CommentCursor = {
        id: anchor.id,
        createdAt: anchor.createdAt,
        direction: "older",
      };
      const before = page;
      page = (await readCommentWindows("APPLICATION", access, cursor, tx)).get(
        first,
      )!;
      assert(page.hasNewer);
      const newest = page.comments.at(-1)!;
      const forward = (
        await readCommentWindows(
          "APPLICATION",
          access,
          { id: newest.id, createdAt: newest.createdAt, direction: "newer" },
          tx,
        )
      ).get(first)!;
      assert.deepEqual(forward, before);
    }
    assert.deepEqual(actual, expected);
  }
}

async function main() {
  const { size } = await requireMatchLab();
  const rollback = new Error("roll back synthetic workspace");
  try {
    await prisma.$transaction(
      async (tx) => {
        await populate(tx);
        await checkOptions(tx);
        await checkTasks(tx);
        await checkComments(tx);
        throw rollback;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.user.count({ where: { id: studentProfileId } }), 0);
  assert.equal(await prisma.opportunity.count(), size);
  console.log(JSON.stringify({ ...report, size, rolledBack: true }));
}
main().finally(() => prisma.$disconnect());
