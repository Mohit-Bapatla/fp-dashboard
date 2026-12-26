import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/student/discover/route";
import { discoverViewer } from "@/lib/student/discover-page";
import {
  makeDeckCursor,
  readDeckCursor,
  type DeckAnchor,
} from "@/lib/student/discover-cursor";
import { appendBatch } from "@/components/campus/discover/window";
import type { DeckPage, DiscoverCard } from "@/components/campus/listing";

const service = vi.hoisted(() => ({
  auth: vi.fn(),
  user: vi.fn(),
  opportunity: vi.fn(),
  query: vi.fn(),
  options: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: service.auth }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    user: { findUnique: service.user },
    opportunity: { findFirst: service.opportunity },
    $queryRaw: service.query,
  },
}));
vi.mock("@/lib/public/directory-facets", () => ({
  getPublicDirectoryCount: async () => 42,
  getPublicOpportunityFilterOptions: service.options,
}));
const student = {
  id: "p1",
  school: "Private school",
  gradeYear: "HS_12",
  city: "Austin",
  state: "TX",
  country: "USA",
  interestedSpecialties: ["Research"],
  opportunityTypes: ["RESEARCH"],
  availability: ["Weekends"],
  careerGoals: "Private goals",
};
const validUser = {
  role: "STUDENT",
  partnerMemberships: [],
  studentProfile: student,
};
const viewer = discoverViewer("user", student.id);
async function request(query: string, status: number, key = viewer) {
  const response = await GET(
    new Request("https://example.invalid/api/student/discover?" + query, {
      headers: { "X-Discover-Viewer": key },
    }),
  );
  expect(response.status).toBe(status);
  expect(response.headers.get("Cache-Control")).toContain("private, no-store");
  expect(response.headers.get("Vary")).toContain("Cookie");
  const body = await response.json();
  expect(JSON.stringify(body)).not.toMatch(
    /Private school|Private goals|p1|private error/,
  );
  if (status !== 200) expect(body).toBeNull();
  return body;
}
describe("Discover read API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.auth.mockResolvedValue({
      userId: "user",
      sessionClaims: { metadata: { role: "STUDENT" } },
    });
    service.user.mockResolvedValue(validUser);
    service.options.mockResolvedValue({
      locations: [],
      paidStatuses: [],
      remoteTypes: [],
      specialties: [],
    });
    service.query.mockResolvedValue([]);
  });
  it("denies signed-out and non-student sessions without reading profiles", async () => {
    service.auth
      .mockResolvedValueOnce({ userId: null })
      .mockResolvedValueOnce({
        userId: "u",
        sessionClaims: { metadata: { role: "STAFF" } },
      });
    await request("mode=page", 401);
    await request("mode=next", 403);
    expect(service.user).not.toHaveBeenCalled();
    expect(service.options).not.toHaveBeenCalled();
  });
  it.each([
    null,
    { ...validUser, role: "STAFF" },
    { ...validUser, partnerMemberships: [{ id: "m" }] },
    { ...validUser, studentProfile: null },
    { ...validUser, studentProfile: { ...student, school: "" } },
  ])("checks database role and profile completeness %#", async (user) => {
    service.user.mockResolvedValue(user);
    await request("mode=detail&card=record", 403);
    expect(service.opportunity).not.toHaveBeenCalled();
    expect(service.options).not.toHaveBeenCalled();
  });
  it("rejects late continuations from an earlier account", async () => {
    await request(
      "mode=next&cursor=anything",
      409,
      discoverViewer("prior", "other"),
    );
    expect(service.options).not.toHaveBeenCalled();
    expect(service.query).not.toHaveBeenCalled();
  });
  it("does not let a supplied account ID redirect a private read", async () => {
    expect(await request("mode=count&studentProfileId=other", 200)).toEqual({
      total: 42,
    });
    expect(service.user).toHaveBeenCalledWith(
      expect.objectContaining({ where: { clerkUserId: "user" } }),
    );
  });
  it("validates modes, bookmark IDs and continuation bounds", async () => {
    for (const query of [
      "mode=admin",
      "mode=detail",
      "mode=detail&card=../other",
      "mode=next&cursor=stale",
      "mode=page&card=id%00b",
    ])
      await request(query, 400);
    expect(service.opportunity).not.toHaveBeenCalled();
    expect(service.query).not.toHaveBeenCalled();
  });
  it("rechecks discoverability before returning a single detail", async () => {
    service.opportunity.mockResolvedValue(null);
    await request("mode=detail&card=hidden", 404);
    expect(service.opportunity).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "hidden",
          status: "PUBLISHED",
          visibility: "PUBLIC_DIRECTORY",
          verificationStatus: "VERIFIED",
          organization: {
            verificationStatus: "VERIFIED",
            isSystemPlaceholder: false,
          },
        }),
      }),
    );
  });
  it("returns only a bounded deck snapshot and an opaque failure on errors", async () => {
    expect(await request("mode=page", 200)).toMatchObject({
      rows: [],
      saved: [],
      total: 42,
    });
    service.user.mockRejectedValue(new Error("private error"));
    await request("mode=page", 503);
  });
});

describe("Discover cursor and working set", () => {
  it("rejects malformed dates, IDs and cross-sort reuse", () => {
    const now = new Date("2026-01-01");
    const row: DeckAnchor = {
      id: "xyz",
      createdAt: now,
      publishedAt: null,
      deadline: null,
      lastVerifiedAt: null,
    };
    const cursor = makeDeckCursor("newest", row);
    expect(readDeckCursor("newest", cursor)).toMatchObject({
      id: "xyz",
      createdAt: now,
      publishedAt: null,
    });
    expect(readDeckCursor("deadline", cursor)).toBeNull();
    for (const input of [
      null,
      "{}",
      '["newest","x",null,null]',
      '["newest","x",null,0.1]',
      '["newest","x",null,9999999999999999]',
      '["newest","../",null,0]',
      "x".repeat(3200),
    ])
      expect(readDeckCursor("newest", input)).toBeNull();
  });
  it("bounds card and saved ID retention across 100,000 cards and drops duplicates", () => {
    let page: DeckPage = {
      rows: [],
      saved: [],
      next: null,
      requestedId: null,
      filterKey: "",
      total: 100000,
      offset: 0,
    };
    let peak = 0;
    for (let start = 0; start < 100000; start += 16) {
      const rows = Array.from(
        { length: 16 },
        (_, n) => ({ id: String(start + n) }) as DiscoverCard,
      );
      page = appendBatch(page, {
        rows,
        saved: rows.map(({ id }) => id),
        next: null,
      });
      peak = Math.max(peak, page.rows.length);
    }
    expect(peak).toBe(33);
    expect(page.saved.length).toBe(33);
    expect(page.offset).toBe(99967);
    const repeated = page.rows.at(-1)!;
    page = appendBatch(page, {
      rows: [repeated, repeated],
      saved: [repeated.id],
      next: null,
    });
    expect(page.rows.filter(({ id }) => id === repeated.id)).toHaveLength(1);
    expect(page.saved.filter((id) => id === repeated.id)).toHaveLength(1);
  });
});
