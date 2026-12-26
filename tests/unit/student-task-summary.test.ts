import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  readTaskSummaries,
  dashboardUrgentTasks,
  applicationDerivedFields,
} from "@/lib/student/task-summary";
import { getApplicationTaskHref } from "@/lib/student/application-tasks";
import { legacyTaskTarget, taskLink } from "@/lib/student/task-link";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/prisma", () => ({ prisma: { $queryRaw: query } }));
const first = {
  id: "app-1",
  opportunityId: "opp",
  completionPercent: 56,
  canSubmit: true,
};
const second = { ...first, id: "app-2", canSubmit: false };
const request = {
  studentProfileId: "owner",
  applications: [first, second],
  now: new Date("2027-03-15T03:30Z"),
  timezone: "America/Chicago",
};
const result = {
  applicationId: first.id,
  total: 80,
  requiredTotal: 20,
  completedRequired: 10,
  hasStructuredPlan: true,
  id: "select",
  required: true,
  status: "NOT_STARTED",
  dueAt: null,
  title: "Select resume",
  type: "SELECT_RESUME",
  sortOrder: 0,
};
function statement() {
  const [parts, ...values] = query.mock.calls[0];
  return Prisma.sql(parts, ...values);
}
describe("workflow task summaries", () => {
  beforeEach(() => {
    query.mockReset();
    query.mockResolvedValue([]);
  });
  it("includes the full owner and readiness checks before limiting the chosen task", async () => {
    query.mockResolvedValueOnce([
      result,
      {
        applicationId: second.id,
        total: 0,
        requiredTotal: 0,
        completedRequired: 0,
        hasStructuredPlan: false,
        id: null,
      },
    ]);
    const rows = await readTaskSummaries(request);
    expect(rows.get(first.id)).toMatchObject({
      hasStructuredPlan: true,
      progress: { percent: 50, usesLegacyFallback: false },
      nextAction: {
        task: { id: "select" },
        href: "/dashboard/student/applications/app-1?task=select#task-select",
      },
    });
    expect(rows.get(second.id)).toMatchObject({
      hasStructuredPlan: false,
      progress: { percent: 56, usesLegacyFallback: true },
      nextAction: null,
    });
    expect(statement().text).toContain('o."studentOwnerProfileId"=');
    expect(statement().text).toContain('a."studentProfileId"=');
    expect(statement().text).toContain("NOT stats.blocked");
    expect(statement().text).toContain("LIMIT 1");
    expect(statement().text).not.toMatch(/description|privateNotes/);
    expect(statement().values).toContainEqual(["app-1"]);
    expect(statement().values).toContainEqual(["app-1", "app-2"]);
    expect(statement().values).toEqual(
      expect.arrayContaining(["owner", "2027-03-14", "2027-03-21"]),
    );
  });
  it("reads only counts for lists and skips work for empty pages", async () => {
    await readTaskSummaries({ ...request, applications: [] });
    await dashboardUrgentTasks("owner", []);
    expect(query).not.toHaveBeenCalled();
    await readTaskSummaries({ ...request, mode: "progress" });
    expect(statement().text).not.toContain("t.label");
    expect(statement().text).not.toContain("ORDER BY");
  });
  it("limits the dashboard to five open actions from this user's recent workspaces", async () => {
    await dashboardUrgentTasks("owner", [first.id]);
    expect(statement().text).toContain("LIMIT 5");
    expect(statement().text).toContain('a."studentProfileId"=');
    expect(statement().text).toContain(
      "t.status NOT IN ('COMPLETE','SKIPPED')",
    );
    expect(statement().values).toContainEqual([first.id]);
  });
  it("rejects oversized summary input and a missing owner during a transaction", async () => {
    await expect(
      dashboardUrgentTasks(
        "owner",
        Array.from({ length: 21 }, (_, i) => String(i)),
      ),
    ).rejects.toThrow(/Too many/);
    await expect(
      applicationDerivedFields(prisma, "owner", first, request.now),
    ).rejects.toThrow(/ownership changed/);
  });
  it("keeps stored calculations in UTC and writes only progress and action title", async () => {
    query.mockResolvedValueOnce([result]);
    expect(
      await applicationDerivedFields(prisma, "owner", first, request.now),
    ).toEqual({ completionPercent: 50, nextAction: "Select resume" });
    expect(statement().values).toContain("2027-03-15");
    expect(statement().text).not.toContain('t."createdAt"');
  });
});
describe("task links", () => {
  it("adds a server-readable task ID and preserves specialized routes", () => {
    const task = {
      id: "task-3",
      applicationId: "app-1",
      type: "CUSTOM" as const,
    };
    expect(getApplicationTaskHref(task, "listing")).toEqual(
      taskLink("/dashboard/student/applications/app-1", task.id),
    );
    expect(
      getApplicationTaskHref(
        { ...task, type: "SUBMIT_INTERNAL_APPLICATION" },
        "listing",
      ),
    ).toBe("/dashboard/student/opportunities/listing/apply");
    expect(taskLink("/workspace", "a&b")).toBe(
      "/workspace?task=a%26b#task-a%26b",
    );
  });
  it("recovers only valid legacy hash links and cannot loop", () => {
    expect(legacyTaskTarget("#task-legacy_3", null)).toBe("legacy_3");
    expect(legacyTaskTarget("#task-legacy_3", "legacy_3")).toBeNull();
    for (const hash of [
      "",
      "#task-",
      "#task-../other",
      "#workspace",
      "#task-" + "x".repeat(257),
    ])
      expect(legacyTaskTarget(hash, null)).toBeNull();
  });
});
