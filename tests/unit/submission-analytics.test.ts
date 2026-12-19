import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdvancedAnalytics } from "@/lib/analytics/advanced-analytics";
import { submittedApplicationScope } from "@/lib/applications/submission";

const db = vi.hoisted(() => ({
  count: vi.fn(),
  submissions: vi.fn(),
  opportunities: vi.fn(),
  profiles: vi.fn(),
  tasks: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { count: db.count },
    application: { count: db.submissions },
    studentProfile: { findMany: db.profiles },
    placementRequest: { count: db.count },
    opportunity: { findMany: db.opportunities },
    outreachTask: { findMany: db.tasks },
  },
}));

describe("submission analytics", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.count.mockResolvedValue(0);
    db.submissions.mockResolvedValue(0);
    db.opportunities.mockResolvedValue([]);
    db.profiles.mockResolvedValue([]);
    db.tasks.mockResolvedValue([]);
  });
  it.each(["7d", "30d", "all"] as const)(
    "uses a single submission period for %s counts and rankings",
    async (range) => {
      await getAdvancedAnalytics(range);
      expect(db.submissions).toHaveBeenCalledTimes(4);
      const { submittedAt } = db.submissions.mock.calls[0][0].where;
      if (range === "all") expect(submittedAt).toEqual({ not: null });
      else expect(submittedAt).toEqual({ gte: expect.any(Date) });
      const period = { ...submittedApplicationScope, submittedAt };
      const opportunity = {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      };
      for (const [{ where }] of db.submissions.mock.calls) {
        expect(where).toMatchObject({ ...period, opportunity });
        expect(where).not.toHaveProperty("createdAt");
        expect(where).not.toHaveProperty("updatedAt");
      }
      expect(db.opportunities.mock.calls[0][0]).toMatchObject({
        where: { ...opportunity, applications: { some: period } },
        select: { _count: { select: { applications: { where: period } } } },
      });
      expect(
        db.profiles.mock.calls[0][0].select.applications.where,
      ).toMatchObject({ ...submittedApplicationScope, opportunity });
    },
  );
  it("ranks by submitted volume before taking the top ten", async () => {
    db.opportunities.mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => ({
        title: String(index + 1),
        _count: { applications: index + 1 },
      })),
    );
    const metrics = await getAdvancedAnalytics("all");
    expect(
      metrics.opportunityApplicantCounts.map(({ value }) => value),
    ).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
  });
});
