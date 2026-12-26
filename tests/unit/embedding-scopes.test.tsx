import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { refreshEmbeddingsAction } from "@/app/dashboard/staff/embeddings/actions";
import { EmbeddingRefreshPanel } from "@/components/staff/embedding-refresh-panel";
import { embeddingScopes } from "@/lib/matching/embedding-scopes";

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  actor: vi.fn(),
  audit: vi.fn(),
  refresh: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/placement-requests/authorization", () => ({
  assertPlacementQueueAccess: mocks.access,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { user: { findUnique: mocks.actor } },
}));
vi.mock("@/lib/matching/embedding-refresh", () => ({
  refreshEmbeddings: mocks.refresh,
}));
vi.mock("@/lib/audit/audit-log", () => ({ createAuditLog: mocks.audit }));

const initial = { error: null, result: null };
function submit(...scopes: string[]) {
  const form = new FormData();
  scopes.forEach((scope) => form.append("scope", scope));
  return refreshEmbeddingsAction(initial, form);
}

describe("Staff embedding refresh scope", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.access.mockResolvedValue({ userId: "synthetic" });
    mocks.actor.mockResolvedValue({ id: "test" });
    mocks.refresh.mockResolvedValue({
      missing: 1,
      stale: 0,
      updated: 0,
      created: 1,
      skipped: 2,
      unavailable: false,
    });
  });
  it("presents a blank scope and a confirmation with a cost warning", () => {
    const html = renderToStaticMarkup(<EmbeddingRefreshPanel />);
    expect(html).toContain("Choose a group");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("incur usage charges");
    expect(html).not.toContain('value="all" selected');
  });
  it("keeps the access check first, even when scope is absent", async () => {
    mocks.access.mockRejectedValue(new Error("Denied"));
    await expect(submit()).rejects.toThrow("Denied");
    expect(mocks.actor).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
  it("rejects absent, ambiguous and unknown scopes without processing anything", async () => {
    for (const scopes of [
      [],
      [""],
      ["unrecognized"],
      ["all", "RESUME"],
      ["all", "all"],
      ["toString"],
      ["__proto__"],
    ]) {
      expect((await submit(...scopes)).error).toBeTruthy();
    }
    expect(mocks.actor).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it.each(Object.keys(embeddingScopes))(
    "keeps the exact explicit scope %s",
    async (scope) => {
      expect((await submit(scope)).scope).toEqual(scope);
      expect(mocks.refresh).toHaveBeenCalledExactlyOnceWith(scope);
      expect(mocks.audit).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({ scope }),
        }),
      );
      expect(mocks.revalidate).toHaveBeenCalledTimes(2);
    },
  );
  it("does not expose upstream error text or retry", async () => {
    mocks.refresh.mockRejectedValue(new Error("internal detail"));
    const state = await submit("OPPORTUNITY");
    expect(state.error).toContain("Check coverage");
    expect(state.error).not.toContain("internal detail");
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });
});
