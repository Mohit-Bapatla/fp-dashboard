import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminFeedbackPage from "@/app/dashboard/admin/feedback/page";
import { PlacementRequestQueuePage } from "@/components/placement-requests/placement-request-queue-page";

const db = vi.hoisted(() => ({
  admin: vi.fn(),
  queue: vi.fn(),
  feedback: vi.fn(),
  count: vi.fn(),
  aggregate: vi.fn(),
  staff: vi.fn(),
  request: vi.fn(),
  current: vi.fn(),
  comments: vi.fn(),
}));
vi.mock("@/lib/admin/authorization", () => ({ assertAdminAccess: db.admin }));
vi.mock("@/lib/placement-requests/authorization", () => ({
  assertPlacementQueueAccess: db.queue,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    feedback: {
      findMany: db.feedback,
      count: db.count,
      aggregate: db.aggregate,
    },
    user: { findMany: db.staff, findUnique: db.current },
    placementRequest: { findMany: db.request, count: db.count },
  },
}));
vi.mock("@/lib/comments/record-comments", () => ({
  getRecordCommentLookup: db.comments,
}));
vi.mock("@/components/placement-requests/placement-request-queue", () => ({
  PlacementRequestQueue: () => null,
  PlacementStaffOptions: () => null,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

const placementPage = (
  searchParams: Record<string, string | string[]>,
  role = "staff",
) =>
  PlacementRequestQueuePage({
    activeHref: "/dashboard/" + role + "/placement-requests",
    title: "Placement requests",
    description: "Requests",
    searchParams,
  });
describe("placement and feedback pagination", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.queue.mockResolvedValue({ userId: "queue-user" });
    db.staff.mockResolvedValue([{ id: "staff-user" }]);
    db.current.mockResolvedValue({ id: "queue-user" });
    db.feedback.mockResolvedValue([]);
    db.request.mockResolvedValue([]);
    db.count.mockResolvedValue(21);
    db.aggregate.mockResolvedValue({ _avg: { rating: null } });
  });
  it("checks role access before requesting staff, student or feedback data", async () => {
    db.admin.mockRejectedValue(new Error("unauthorized"));
    db.queue.mockRejectedValue(new Error("unauthorized"));
    await expect(
      AdminFeedbackPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("unauthorized");
    await expect(placementPage({})).rejects.toThrow("unauthorized");
    for (const query of [
      db.count,
      db.staff,
      db.request,
      db.feedback,
      db.comments,
      db.aggregate,
    ])
      expect(query).not.toHaveBeenCalled();
  });
  it.each(["admin", "staff"])(
    "preserves %s filters on the last available page without loading obsolete comments",
    async (role) => {
      await expect(
        placementPage(
          {
            q: [" East + West ", "ignored"],
            page: "5",
            assignedStaffId: "staff-user",
            status: "NEW",
            priority: "HIGH",
          },
          role,
        ),
      ).rejects.toThrow(
        "/dashboard/" +
          role +
          "/placement-requests?q=East+%2B+West&status=NEW&priority=HIGH&assignedStaffId=staff-user&page=2",
      );
      expect(db.request).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 80,
          take: 20,
          orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
          where: expect.objectContaining({
            status: "NEW",
            priority: "HIGH",
            assignedStaffId: "staff-user",
          }),
        }),
      );
      expect(db.comments).not.toHaveBeenCalled();
    },
  );
  it("drops unknown staff, invalid status, priority and unsafe offsets", async () => {
    await placementPage({
      assignedStaffId: "non-staff",
      status: "wrong",
      priority: "none",
      page: "999999999999",
    });
    expect(db.request).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, take: 20, skip: 0 }),
    );
    expect(db.count).toHaveBeenCalledTimes(4);
  });
  it("uses the same feedback filter for the page, count and average", async () => {
    const where = { feedbackType: "STAFF_MATCH_QUALITY" };
    await expect(
      AdminFeedbackPage({
        searchParams: Promise.resolve({ ...where, page: "3" }),
      }),
    ).rejects.toThrow(
      "/dashboard/admin/feedback?feedbackType=STAFF_MATCH_QUALITY&page=2",
    );
    expect(db.feedback).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip: 40,
        take: 20,
      }),
    );
    expect(db.count).toHaveBeenCalledWith({ where });
    expect(db.aggregate).toHaveBeenCalledWith({
      where,
      _avg: { rating: true },
    });
  });
  it("discards unknown feedback types and returns to the first page for an empty result", async () => {
    db.count.mockResolvedValue(0);
    await expect(
      AdminFeedbackPage({
        searchParams: Promise.resolve({ feedbackType: "wrong", page: "7" }),
      }),
    ).rejects.toThrow(/\/dashboard\/admin\/feedback$/);
    expect(db.count).toHaveBeenCalledWith({ where: {} });
  });
});
