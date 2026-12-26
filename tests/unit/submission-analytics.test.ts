import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { getAdvancedAnalytics } from "@/lib/analytics/advanced-analytics";
import {
  getAdminOpportunityVolume,
  getPartnerOpportunityVolume,
  getPartnerAverageReviewDays,
} from "@/lib/analytics/opportunity-volume";
import { submittedStatuses } from "@/lib/applications/submission";

const db = vi.hoisted(() => ({
  count: vi.fn(),
  raw: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { count: db.count },
    placementRequest: { count: db.count },
    $queryRaw: db.raw,
  },
}));

function submittedQueries() {
  return db.raw.mock.calls
    .map(([strings, ...values]) => ({
      sql: (strings as TemplateStringsArray)
        .map((fragment, i) => fragment + (values[i]?.sql ?? ""))
        .join(""),
      values: values.flatMap((v: Prisma.Sql) => v?.values ?? [v]),
    }))
    .filter(({ sql }) => sql.includes('"Application"'));
}

describe("submission analytics", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.count.mockResolvedValue(0);
    db.raw.mockImplementation(async (fragments: TemplateStringsArray) => {
      const sql = fragments.join("");
      if (sql.includes('"withResume"'))
        return [{ completed: 4, withResume: 1, withSubmission: 3 }];
      if (sql.includes("AS submitted"))
        return [{ submitted: 12, reviewed: 8, interview: 4, accepted: 2 }];
      if (sql.includes("AS days")) return [{ days: null }];
      return [];
    });
  });
  it.each(["7d", "30d", "all"] as const)(
    "uses the same submission period for %s counts and rankings",
    async (range) => {
      const report = await getAdvancedAnalytics(range);
      expect(report.applicationFunnel.map((x) => x.value)).toEqual([
        12, 8, 4, 2,
      ]);
      expect(report.studentFunnel.map((x) => x.value)).toEqual([0, 4, 1, 3]);
      const queries = submittedQueries();
      expect(queries).toHaveLength(3);
      for (const { sql, values } of queries) {
        expect(sql).toContain("o.visibility = 'PUBLIC_DIRECTORY'");
        expect(sql).toContain('NOT org."isSystemPlaceholder"');
        expect(sql).toContain('a."submittedAt" IS NOT NULL');
        expect(sql).toContain("a.status IN");
        expect(values).toEqual(expect.arrayContaining(submittedStatuses));
        expect(values).not.toContain("DRAFT");
        expect(sql).not.toMatch(/a\."(createdAt|updatedAt)"/);
      }
      const period = queries.filter(({ sql }) =>
        sql.includes('a."submittedAt" >='),
      );
      if (range === "all") expect(period).toHaveLength(0);
      else {
        expect(period).toHaveLength(2);
        const cutoff = db.count.mock.calls[0][0].where.createdAt.gte as Date;
        for (const { values } of period)
          expect(values).toContain(cutoff.toISOString());
      }
    },
  );
  it("ranks genuine submission volume before limiting, and only pads the overview with zeroes", async () => {
    await getAdminOpportunityVolume({ kind: "period", cutoff: null });
    await getAdminOpportunityVolume({ kind: "overview" });
    const [period, overview] = submittedQueries();
    for (const q of [period, overview]) {
      expect(q.sql).toMatch(
        /GROUP BY a\."opportunityId"[\s\S]*ORDER BY totals\.applications DESC, o\.title, o\.id\s+LIMIT 10/,
      );
    }
    expect(period.sql).not.toContain("UNION ALL");
    expect(overview.sql).toContain("NOT EXISTS");
    expect(overview.sql).toContain("10 - (SELECT count(*) FROM ranked)");
  });
  it("treats unlinked partners as empty and binds organization scope in both reports", async () => {
    expect(await getPartnerOpportunityVolume("", 1)).toEqual([]);
    expect(await getPartnerAverageReviewDays("")).toBeNull();
    expect(db.raw).not.toHaveBeenCalled();
    const actor = "' OR 1=1 --";
    await getPartnerOpportunityVolume(actor, 2);
    await getPartnerAverageReviewDays(actor);
    const queries = submittedQueries();
    expect(queries).toHaveLength(2);
    for (const { sql, values } of queries) {
      expect(sql).toContain('FROM "PartnerMember" m');
      expect(sql).toContain('m."organizationId" = o."organizationId"');
      expect(sql).toContain('m."userId" =');
      expect(sql).not.toContain(actor);
      expect(values).toContain(actor);
      expect(values).toEqual(expect.arrayContaining(submittedStatuses));
    }
  });
});
