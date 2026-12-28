import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { getStudentWeeklyPlan } from "@/lib/student/weekly-plan";
import {
  weeklyCursorSql,
  type WeeklyRow,
} from "@/lib/student/weekly-plan-query";

const db = vi.hoisted(() => ({
  profile: vi.fn(),
  transaction: vi.fn(),
  execute: vi.fn(),
  read: vi.fn(),
  recommend: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    studentProfile: { findUnique: db.profile },
    $transaction: db.transaction,
  },
}));
vi.mock("@/lib/matching/recommendations", () => ({
  getRecommendedOpportunities: db.recommend,
}));
const input = {
  studentProfileId: "my-profile",
  now: new Date("2027-02-01T01:00:00Z"),
  timezone: "America/Chicago",
};
const base = {
  priority: 1,
  source: "deadline",
  application: "application",
  title: "Research",
  organization: "Lab",
  taskType: null,
} as const;
function deadline(value: string, source = "deadline"): WeeklyRow {
  return { ...base, source, kind: "deadline", date: new Date(value) };
}
describe("bounded weekly plan", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.profile.mockResolvedValue({ id: input.studentProfileId });
    db.recommend.mockResolvedValue([]);
    db.read.mockResolvedValue([]);
    db.transaction.mockImplementation((body) =>
      body({ $queryRaw: db.read, $executeRaw: db.execute }),
    );
  });
  it("projects only the profile key and returns early if the account is gone", async () => {
    db.profile.mockResolvedValueOnce(null);
    expect(await getStudentWeeklyPlan(input)).toEqual({
      items: [],
      generatedAt: input.now,
      timezone: input.timezone,
    });
    expect(db.profile).toHaveBeenCalledWith({
      where: { id: "my-profile" },
      select: { id: true },
    });
    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.recommend).not.toHaveBeenCalled();
  });
  it("binds the acting profile on each source and does not select private notes, flags or contact details", () => {
    const query = weeklyCursorSql(
      input.studentProfileId,
      input.now,
      input.timezone,
    );
    expect(
      query.values.filter((value) => value === input.studentProfileId),
    ).toHaveLength(3);
    expect(query.text).not.toContain(input.studentProfileId);
    expect(query.text).toContain('a."studentProfileId"=');
    expect(query.text).toContain('o."studentOwnerProfileId"=');
    expect(query.text).toContain('s."studentProfileId"=');
    expect(query.text).toContain('s."interviewRequestId"=i.id');
    expect(query.text).toContain('s."dismissedAt" IS NULL');
    expect(query.text).not.toMatch(
      /privateNotes|meetingLink|\blabel\b|email|parsed|extracted|watchSnapshot/,
    );
  });
  it("uses local days for precise deadlines, preserves date-only labels and removes expired times", async () => {
    db.read.mockResolvedValueOnce([
      deadline("2027-02-01T00:30:00Z", "expired"),
      deadline("2027-02-01T03:00:00Z", "today"),
      deadline("2027-02-01T00:00:00Z", "tomorrow"),
      deadline("2027-02-08T02:00:00Z", "end"),
      deadline("2027-02-08T06:00:00Z", "outside"),
    ]);
    const { items } = await getStudentWeeklyPlan(input);
    expect(items).toHaveLength(3);
    const details = items.map((row) => row.detail);
    expect(details).toContain(
      "Lab · Due today, Jan 31, 2027, 9:00 PM (America/Chicago).",
    );
    expect(details).toContain("Lab · Due tomorrow, Feb 1, 2027.");
    expect(details).toContain(
      "Lab · Due in 7 days, Feb 7, 2027, 8:00 PM (America/Chicago).",
    );
  });
  it("uses local days ahead of UTC as well as across a daylight saving transition", async () => {
    db.read.mockResolvedValueOnce([deadline("2027-01-31T16:00:00Z")]);
    const tokyo = await getStudentWeeklyPlan({
      ...input,
      now: new Date("2027-01-31T15:00:00Z"),
      timezone: "Asia/Tokyo",
    });
    expect(tokyo.items[0].detail).toContain(
      "Due today, Feb 1, 2027, 1:00 AM (Asia/Tokyo)",
    );
    db.read.mockResolvedValueOnce([deadline("2027-03-14T08:15:00Z")]);
    const spring = await getStudentWeeklyPlan({
      ...input,
      now: new Date("2027-03-14T07:50:00Z"),
    });
    expect(spring.items[0].detail).toContain(
      "Due today, Mar 14, 2027, 3:15 AM (America/Chicago)",
    );
  });
  it("always treats a meeting as an instant and uses zoned labels for an opening and a private target", async () => {
    db.read.mockResolvedValueOnce([
      { ...base, kind: "interview", date: new Date("2027-02-02T00:00:00Z") },
      { ...base, kind: "opening", date: new Date("2027-02-02T02:30:00Z") },
      { ...base, kind: "target", date: new Date("2027-02-02T01:00:00Z") },
    ]);
    const { items } = await getStudentWeeklyPlan(input);
    expect(items.map((row) => row.detail)).toEqual([
      "Due tomorrow, Feb 1, 2027, 7:00 PM (America/Chicago).",
      "Feb 1, 2027, 6:00 PM",
      "Lab · Opens Feb 1, 2027, 8:30 PM (America/Chicago).",
    ]);
  });
  it("reads all equal-rank ties but stops before later pages and skips unnecessary recommendations", async () => {
    const candidates = Array.from({ length: 64 }, (_, i) => ({
      ...deadline("2027-02-02", String(i)),
      title: "Title " + String(100 - i).padStart(3, "0"),
    }));
    const full = [
      ...candidates.slice(0, 63),
      { ...deadline("2027-02-03", "last"), title: "A later title" },
    ];
    db.read
      .mockResolvedValueOnce(full.slice(0, 32))
      .mockResolvedValueOnce(full.slice(32));
    const { items } = await getStudentWeeklyPlan(input);
    expect(items).toHaveLength(12);
    expect(items[0].title).toBe("Title 038 closes this week");
    expect(db.read).toHaveBeenCalledTimes(2);
    expect(db.recommend).not.toHaveBeenCalled();
    expect(db.read.mock.calls[0][0][0]).toMatch(/FETCH FORWARD 32/);
    expect((db.execute.mock.calls[0][0] as Prisma.Sql).text).toContain(
      "DECLARE weekly_plan",
    );
    expect(db.execute.mock.calls[1][0][0]).toContain("CLOSE weekly_plan");
  });
  it("closes the cursor after a read error and propagates failures", async () => {
    db.read.mockRejectedValueOnce(new Error("synthetic failure"));
    await expect(getStudentWeeklyPlan(input)).rejects.toThrow(
      "synthetic failure",
    );
    expect(db.execute.mock.calls[1][0][0]).toContain("CLOSE weekly_plan");
    expect(db.recommend).not.toHaveBeenCalled();
  });
  it("keeps at most three recent matches after higher priority items", async () => {
    db.recommend.mockResolvedValue(
      Array.from({ length: 6 }, (_, id) => ({
        opportunity: {
          id: "row-" + id,
          title: "Opportunity " + id,
          deadline: null,
          organization: { name: "Lab" },
        },
        eligibility: { category: "POSSIBLE_MATCH" },
      })),
    );
    db.read.mockResolvedValueOnce([
      { ...base, kind: "confirmation", date: null },
    ]);
    const { items } = await getStudentWeeklyPlan(input);
    expect(db.recommend).toHaveBeenCalledWith(input.studentProfileId, {
      now: input.now,
      section: "new",
    });
    expect(items.map((i) => i.category)).toEqual([
      "CONFIRMATION",
      "NEW_OPPORTUNITY",
      "NEW_OPPORTUNITY",
      "NEW_OPPORTUNITY",
    ]);
  });
});
