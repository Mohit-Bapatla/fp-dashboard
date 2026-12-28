import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { readStudentTaskPage } from "@/lib/student/task-page";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/prisma", () => ({ prisma: { $queryRaw: query } }));
const request = {
  studentProfileId: "private-owner",
  now: new Date("2027-03-15T03:30Z"),
  timezone: "America/Chicago",
  page: 1,
};
const sql = (call: number) => {
  const [template, ...values] = query.mock.calls[call];
  return Prisma.sql(template, ...values);
};

describe("student task page", () => {
  beforeEach(() => {
    query.mockReset();
    query.mockResolvedValue([]);
  });
  it("always checks ownership and clamps page offsets before selecting descriptions", async () => {
    query.mockResolvedValueOnce([{ total: 232, matched: 41, position: null }]);
    const page = await readStudentTaskPage({
      ...request,
      filters: { applicationId: "selected-application", type: "CUSTOM" },
      page: 999,
    });
    expect(page).toMatchObject({
      totalTasks: 232,
      totalCount: 41,
      page: 3,
      totalPages: 3,
    });
    for (const statement of [sql(0), sql(1)]) {
      expect(statement.text).toContain('a."studentProfileId"=');
      expect(statement.text).toContain('o."studentOwnerProfileId"=');
      expect(statement.text).not.toContain("private-owner");
      expect(statement.values).toEqual(
        expect.arrayContaining([
          "private-owner",
          "selected-application",
          "CUSTOM",
        ]),
      );
    }
    expect(sql(0).text).not.toMatch(/description|row_number/);
    expect(sql(1).text).toContain("t.label ASC, t.id ASC");
    expect(sql(1).values.slice(-2)).toEqual([20, 40]);
  });
  it("uses the student's calendar date and excludes completed items in due filters", async () => {
    query.mockResolvedValueOnce([{ total: 12, matched: 0, position: null }]);
    const page = await readStudentTaskPage({
      ...request,
      filters: { due: "THIS_WEEK", completion: "COMPLETED" },
    });
    expect(page.totalCount).toBe(0);
    expect(query).toHaveBeenCalledTimes(1);
    expect(sql(0).values).toEqual(
      expect.arrayContaining(["2027-03-14", "2027-03-21"]),
    );
    expect(sql(0).text).toContain("NOT (t.status IN ('COMPLETE','SKIPPED'))");
  });
  it("resolves deep links only inside their application and skips untrusted IDs", async () => {
    query.mockResolvedValueOnce([{ total: 81, matched: 81, position: 41 }]);
    const workspace = { applicationId: "own-app", target: "wanted" };
    const page = await readStudentTaskPage({ ...request, workspace });
    expect(page.page).toBe(3);
    expect(sql(0).text).toContain("row_number()");
    expect(sql(0).values).toContain("wanted");
    expect(sql(1).values).toContain("own-app");
    query.mockResolvedValueOnce([{ total: 0, matched: 0, position: null }]);
    await readStudentTaskPage({
      ...request,
      workspace: { ...workspace, target: "x".repeat(257) },
    });
    expect(sql(2).text).not.toContain("row_number()");
  });
});
