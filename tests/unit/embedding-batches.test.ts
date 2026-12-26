import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { refreshEmbeddingsAction } from "@/app/dashboard/staff/embeddings/actions";
import {
  embeddingTypes,
  leaseAction,
  leaseKey,
  type Candidate,
} from "@/lib/matching/embedding-query";
import { getEmbeddingCoverage } from "@/lib/matching/embedding-refresh";

const db = vi.hoisted(() => ({
  read: vi.fn(),
  transaction: vi.fn(),
  verify: vi.fn(),
  write: vi.fn(),
  audit: vi.fn(),
  release: vi.fn(),
  provider: vi.fn(),
  configured: vi.fn(),
  staff: vi.fn(),
  user: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $queryRaw: db.read,
    $transaction: db.transaction,
    actionRateLimit: { deleteMany: db.release },
    user: { findUnique: db.user },
  },
}));
vi.mock("@/lib/ai/openai", () => ({ hasOpenAiApiKey: db.configured }));
vi.mock("@/lib/ai/embeddings", () => ({ createEmbeddingForText: db.provider }));
vi.mock("@/lib/placement-requests/authorization", () => ({
  assertPlacementQueueAccess: db.staff,
}));
vi.mock("next/cache", () => ({ revalidatePath: db.revalidate }));

function submit(scope = "OPPORTUNITY") {
  const data = new FormData();
  data.set("scope", scope);
  return refreshEmbeddingsAction({ error: null, result: null }, data);
}
function rows(
  n: number,
  entityType: Candidate["entityType"] = "OPPORTUNITY",
): Candidate[] {
  return Array.from({ length: n }, (_, i) => ({
    entityType,
    entityId: entityType + "-" + i,
    content: "private text " + i,
    previous: i % 2 ? "old" : null,
  }));
}
const vector = {
  available: true,
  contentHash: "new",
  model: "mocked",
  embedding: [0.2, -0.2],
  dimensions: 2,
};
const expectRelease = () =>
  expect(db.release).toHaveBeenCalledWith({
    where: { id: "lease", key: leaseKey, action: leaseAction },
  });

describe("staff embedding batches", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.staff.mockResolvedValue({ userId: "clerk-staff" });
    db.user.mockResolvedValue({ id: "staff", role: "STAFF" });
    db.configured.mockReturnValue(true);
    db.read.mockResolvedValue([{ id: "lease" }]);
    db.verify.mockResolvedValue([{ id: "lease" }]);
    db.transaction.mockImplementation((body) =>
      body({
        $queryRaw: db.verify,
        $executeRaw: db.write,
        auditLog: { create: db.audit },
      }),
    );
    db.write.mockResolvedValue(1);
    db.provider.mockResolvedValue(vector);
  });
  it("rejects an unknown scope, missing internal user, or a demoted account before acquiring work", async () => {
    expect((await submit("everyone")).error).toContain("scope");
    db.user
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "student", role: "STUDENT" });
    for (let i = 0; i < 2; i++)
      expect((await submit("all")).error).toContain("Staff access");
    expect(db.staff).toHaveBeenCalledTimes(3);
    expect(db.read).not.toHaveBeenCalled();
    expect(db.provider).not.toHaveBeenCalled();
  });
  it("preserves the route's authorization redirect", async () => {
    db.staff.mockRejectedValueOnce(new Error("redirect"));
    await expect(submit()).rejects.toThrow("redirect");
    expect(db.user).not.toHaveBeenCalled();
    expect(db.read).not.toHaveBeenCalled();
  });
  it("aggregates counts in a single SQL query with no provider calls", async () => {
    const aggregate = {
      total: 100100,
      missing: 2,
      upToDate: 100096,
      stale: 2,
      noContent: 1,
    };
    db.read.mockResolvedValueOnce([aggregate]);
    expect(await getEmbeddingCoverage()).toEqual(aggregate);
    expect(db.read).toHaveBeenCalledTimes(1);
    const query = db.read.mock.calls[0][0] as Prisma.Sql;
    expect(query.text).toContain('sum(present-stale)::int AS "upToDate"');
    expect(query.text).not.toContain("e.embedding");
    expect(db.provider).not.toHaveBeenCalled();
  });
  it("never releases another worker's lease or charges a duplicate request", async () => {
    db.read.mockResolvedValueOnce([]);
    expect((await submit()).result?.busy).toBe(true);
    expect(db.read).toHaveBeenCalledOnce();
    expect(db.release).not.toHaveBeenCalled();
    expect(db.audit).not.toHaveBeenCalled();
    expect(db.revalidate).not.toHaveBeenCalled();
    expect(db.provider).not.toHaveBeenCalled();
  });
  it("does not fetch or send source text with a missing API key", async () => {
    db.configured.mockReturnValue(false);
    expect((await submit()).result?.unavailable).toBe(true);
    expect(db.read).toHaveBeenCalledOnce();
    expect(db.provider).not.toHaveBeenCalled();
    expect(db.audit).toHaveBeenCalledOnce();
    expectRelease();
  });
  it("caps a single scope at eight and records only counters for the authenticated actor", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "lease" }])
      .mockResolvedValueOnce(rows(9));
    expect((await submit()).result).toMatchObject({
      created: 4,
      updated: 4,
      missing: 4,
      stale: 4,
      more: true,
    });
    expect(db.provider).toHaveBeenCalledTimes(8);
    expect(db.provider).toHaveBeenCalledWith("private text 0", 4000);
    expect(db.read.mock.calls[1][0].values.at(-1)).toBe(9);
    expect(db.verify.mock.calls[0][0].values).toEqual(
      expect.arrayContaining(["staff", "lease"]),
    );
    expect(db.write).toHaveBeenCalledTimes(8);
    expect(db.audit.mock.calls[0][0].data.actorId).toBe("staff");
    expect(db.audit).toHaveBeenCalledTimes(1);
    expect(db.audit.mock.calls[0][0].data.metadata.scope).toBe("OPPORTUNITY");
    expect(JSON.stringify(db.audit.mock.calls[0])).not.toMatch(
      /private text|OPPORTUNITY-0|mocked|old|new/,
    );
    expect(db.revalidate).toHaveBeenCalledTimes(2);
    expectRelease();
  });
  it("shares the budget fairly across scopes", async () => {
    db.read.mockResolvedValueOnce([{ id: "lease" }]);
    for (const type of embeddingTypes)
      db.read.mockResolvedValueOnce(rows(3, type));
    expect((await submit("all")).result).toMatchObject({
      created: 4,
      updated: 4,
      more: true,
    });
    expect(db.provider).toHaveBeenCalledTimes(8);
    for (const [query] of db.read.mock.calls.slice(1))
      expect(query.values.at(-1)).toBe(3);
    expectRelease();
  });
  it("stops on the first failure and preserves earlier successes", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "lease" }])
      .mockResolvedValueOnce(rows(4));
    db.provider
      .mockResolvedValueOnce(vector)
      .mockResolvedValueOnce({ available: false, reason: "request-failed" });
    expect((await submit()).result).toMatchObject({
      created: 1,
      updated: 0,
      failed: 1,
      more: true,
    });
    expect(db.provider).toHaveBeenCalledTimes(2);
    expect(db.write).toHaveBeenCalledOnce();
    expectRelease();
  });
  it("treats a changed or removed source as skipped and permits a recheck", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "lease" }])
      .mockResolvedValueOnce(rows(1));
    db.write.mockResolvedValueOnce(0);
    expect((await submit()).result).toMatchObject({
      created: 0,
      skipped: 1,
      more: true,
    });
    expectRelease();
  });
  it("rejects an expired lease without writing anything or disclosing source details", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "lease" }])
      .mockResolvedValueOnce(rows(1));
    db.verify.mockResolvedValueOnce([]);
    const state = await submit();
    expect(state.result).toBeNull();
    expect(state.error).toContain("try again");
    expect(state.error).not.toMatch(/lease|private text/);
    expect(db.write).not.toHaveBeenCalled();
    expect(db.audit).not.toHaveBeenCalled();
    expectRelease();
  });
  it("masks errors during a transaction and releases the lease", async () => {
    db.read
      .mockResolvedValueOnce([{ id: "lease" }])
      .mockResolvedValueOnce(rows(1));
    db.audit.mockRejectedValueOnce(
      new Error("database message with private text"),
    );
    const state = await submit();
    expect(state.result).toBeNull();
    expect(state.error).not.toMatch(/database|private text/);
    expect(db.revalidate).not.toHaveBeenCalled();
    expectRelease();
  });
});
