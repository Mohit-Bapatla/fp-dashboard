import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminUsersPage from "@/app/dashboard/admin/users/page";

const db = vi.hoisted(() => ({
  access: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
}));
vi.mock("@/lib/admin/authorization", () => ({ assertAdminAccess: db.access }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { user: db } }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

describe("admin account directory", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.findMany.mockResolvedValue([]);
    db.count.mockResolvedValue(21);
  });
  it("requests access before any account lookup", async () => {
    db.access.mockRejectedValue(new Error("No account access"));
    await expect(
      AdminUsersPage({ searchParams: Promise.resolve({ page: "2" }) }),
    ).rejects.toThrow("No account access");
    expect(db.findMany).not.toHaveBeenCalled();
    expect(db.count).not.toHaveBeenCalled();
  });
  it("retains validated filters and returns to the last available page", async () => {
    const params = {
      q: [" Health + Care ", "discard"],
      page: "3",
      role: "PARTNER",
      status: "unlinked",
    };
    await expect(
      AdminUsersPage({ searchParams: Promise.resolve(params) }),
    ).rejects.toThrow(
      "/dashboard/admin/users?q=Health+%2B+Care&role=PARTNER&status=unlinked&page=2",
    );
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 40,
        take: 20,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        where: expect.objectContaining({
          role: "PARTNER",
          AND: expect.arrayContaining([
            expect.objectContaining({
              OR: expect.arrayContaining([
                { email: { contains: "Health + Care", mode: "insensitive" } },
              ]),
            }),
          ]),
        }),
      }),
    );
  });
  it("never forwards an oversized skip to the database", async () => {
    await AdminUsersPage({
      searchParams: Promise.resolve({
        page: "9007199254740991",
        q: [" ", "other"],
      }),
    });
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, where: {} }),
    );
  });
});
