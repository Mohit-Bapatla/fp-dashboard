import { NextRequest } from "next/server";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { POST } from "@/app/api/discover-visit/route";
import {
  insightPage,
  visibleCount,
  visiblePercent,
} from "@/lib/analytics/discover-events";
import { issueReferral } from "@/lib/public/referral";
const db = vi.hoisted(() => ({
  auth: vi.fn(),
  rate: vi.fn(),
  first: vi.fn(),
  save: vi.fn(),
  del: vi.fn(),
  account: vi.fn(),
  profile: vi.fn(),
  clear: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: db.auth }));
vi.mock("@/lib/security/rate-limit", () => ({
  enforcePublicRateLimit: db.rate,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    discoverVisit: {
      findFirst: db.first,
      createMany: db.save,
      deleteMany: db.del,
      updateMany: db.clear,
    },
    user: { findUnique: db.account },
    studentProfile: { findUnique: db.profile },
  },
}));
const now = new Date("2026-12-20T12:30Z");
function post(data: unknown, cookie = "", extra: Record<string, string> = {}) {
  const body = JSON.stringify(data);
  return POST(
    new NextRequest("https://example.org/api/discover-visit", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": String(body.length),
        "sec-fetch-site": "same-origin",
        cookie,
        ...extra,
      },
      body,
    }),
  );
}
async function consent() {
  const res = await post({ event: "consent", adult: true });
  expect(res.status).toBe(204);
  expect(res.headers.get("set-cookie")).toContain("HttpOnly");
  expect(res.headers.get("set-cookie")).toContain("Path=/api/discover-visit");
  expect(db.save).not.toHaveBeenCalled();
  return res.headers.get("set-cookie")!.split(";")[0];
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("DISCOVER_REFERRAL_SECRET", "isolated-test-key");
  vi.useFakeTimers();
  vi.setSystemTime(now);
  db.auth.mockResolvedValue({ userId: null });
  db.rate.mockResolvedValue({ allowed: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
describe("optional Discover measurement", () => {
  it.each([
    "/opportunities/guides",
    "/opportunities/collection",
    "/opportunities/guides/paid",
    "/opportunities",
  ])("excludes %s from listing detail counts", (path) =>
    expect(insightPage(path)).toBe("visit"),
  );
  it("does not count private or unrelated routes", () => {
    expect(insightPage("/dashboard/admin")).toBeNull();
    expect(insightPage("/dashboard/student/profile")).toBeNull();
    expect(insightPage("/sign-in")).toBeNull();
    expect(insightPage("/opportunities/id-1")).toBe("detail");
  });
  it("masks small denominators and rare conversions", () => {
    expect(visibleCount(4)).toBe("<5");
    expect(visiblePercent(2, 10)).toBe("—");
    expect(visiblePercent(6, 12)).toBe("50.0%");
  });
  it("requires explicit adult opt-in and rejects invented milestones", async () => {
    expect((await post({ event: "visit" })).status).toBe(403);
    expect((await post({ event: "consent" })).status).toBe(400);
    expect((await post({ event: "registered" }, await consent())).status).toBe(
      400,
    );
    expect(db.save).not.toHaveBeenCalled();
  });
  it("rejects foreign origins, oversized payloads and rate limits", async () => {
    expect(
      (
        await post({ event: "consent", adult: true }, "", {
          origin: "https://example.net",
        })
      ).status,
    ).toBe(403);
    expect(
      (await post({ event: "consent", adult: true, data: "x".repeat(600) }))
        .status,
    ).toBe(403);
    db.rate.mockResolvedValue({ allowed: false });
    expect((await post({ event: "consent", adult: true })).status).toBe(429);
    expect(db.save).not.toHaveBeenCalled();
  });
  it.each(["forget", "sec-gpc", "dnt"])(
    "honors %s without recording more events",
    async (mode) => {
      const token = await consent();
      const res = await post(
        { event: mode === "forget" ? "forget" : "visit" },
        token,
        { [mode]: "1" },
      );
      expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
      expect(db.del).toHaveBeenCalledOnce();
      expect(db.save).not.toHaveBeenCalled();
    },
  );
  it("rejects known minors and old cookies", async () => {
    const token = await consent();
    db.auth.mockResolvedValue({ userId: "private" });
    db.account.mockResolvedValue({
      role: "STUDENT",
      studentProfile: { ageYears: 17 },
    });
    expect((await post({ event: "visit" }, token)).status).toBe(403);
    vi.setSystemTime(new Date(+now + 32 * 86400000));
    expect((await post({ event: "visit" }, token)).status).toBe(403);
    expect(db.save).not.toHaveBeenCalled();
  });
  it("records a verified channel without URLs, raw referral or account identifiers", async () => {
    const token = await consent();
    const ref = issueReferral("owner")!;
    await post(
      {
        event: "outbound",
        source: "student@example.org",
        query: "sensitive",
        ref,
      },
      token,
    );
    const call = db.save.mock.calls[0][0];
    expect(call.skipDuplicates).toBe(true);
    expect(call.data.map((r: { event: string }) => r.event)).toEqual([
      "visit",
      "outbound",
      "entry",
    ]);
    expect(call.data[0].channel).toBe("referral");
    for (const text of [
      ref,
      "student@example.org",
      "sensitive",
      token,
      "owner",
    ])
      expect(JSON.stringify(call)).not.toContain(text);
  });
  it("anchors milestones to their action dates and excludes dismissals", async () => {
    const token = await consent();
    db.auth.mockResolvedValue({ userId: "private" });
    db.first.mockResolvedValue({ day: now, channel: "school", referral: null });
    db.account.mockResolvedValue({
      id: "id",
      createdAt: now,
      role: "STUDENT",
      studentProfile: { ageYears: 18 },
    });
    db.profile.mockResolvedValue({
      savedOpportunities: [{ createdAt: now }],
      applications: [],
    });
    vi.setSystemTime(new Date(+now + 86400000));
    await post({ event: "visit" }, token);
    expect(
      db.profile.mock.calls[0][0].select.savedOpportunities.where.dismissedAt,
    ).toBeNull();
    expect(db.save.mock.calls[0][0].data).toMatchObject([
      { event: "visit", day: new Date("2026-12-21") },
      { event: "registered", day: new Date("2026-12-20") },
      { event: "activated", day: new Date("2026-12-20") },
    ]);
  });
});
