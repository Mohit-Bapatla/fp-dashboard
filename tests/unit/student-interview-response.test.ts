import { beforeEach, describe, expect, it, vi } from "vitest";
import { respondToInterviewRequest } from "@/app/dashboard/interviews/actions";

const db = vi.hoisted(() => ({
  interview: vi.fn(),
  save: vi.fn(),
  slot: vi.fn(),
  clear: vi.fn(),
  transaction: vi.fn(),
  audit: vi.fn(),
  notifications: vi.fn(),
  redirect: vi.fn(),
  student: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: db.redirect }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    interviewRequest: { findFirst: db.interview },
    $transaction: db.transaction,
  },
}));
vi.mock("@/lib/audit/audit-log", () => ({ createAuditLog: db.audit }));
vi.mock("@/lib/notifications/notifications", () => ({
  createNotifications: db.notifications,
}));
vi.mock("@/lib/student/authorization", () => ({
  assertStudentAccess: db.student,
}));
vi.mock("@/lib/student/profile", () => ({
  getCurrentStudentProfile: vi.fn().mockResolvedValue({
    id: "user",
    studentProfile: {
      id: "owner",
      school: "School",
      gradeYear: "HS_10",
      city: "Austin",
      state: "TX",
      country: "USA",
      interestedSpecialties: ["Health"],
      opportunityTypes: ["RESEARCH"],
      availability: ["Weekends"],
      careerGoals: "Learn",
    },
  }),
}));
vi.mock("@/lib/partner/context", () => ({ getCurrentPartnerContext: vi.fn() }));
const startsAt = new Date("2029-05-23T14:30:00Z");
const path = "/dashboard/student/applications?view=active&page=2";
const interview = {
  id: "request",
  application: {
    opportunity: {
      title: "Research placement",
      organization: { members: [{ userId: "member" }] },
    },
  },
  proposedSlots: [{ id: "later-slot", startsAt }],
};
function respond(slotId: string, response = "accept") {
  const body = new FormData();
  body.set("interviewId", "request");
  body.set("slotId", slotId);
  body.set("response", response);
  body.set("redirectTo", path);
  return respondToInterviewRequest(body);
}

describe("student interview selection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.student.mockResolvedValue({ userId: "clerk-id" });
    db.interview.mockResolvedValue(interview);
    db.transaction.mockImplementation((run) =>
      run({
        proposedInterviewSlot: { updateMany: db.clear, update: db.slot },
        interviewRequest: { update: db.save },
      }),
    );
    db.redirect.mockImplementation(() => {
      throw new Error("redirect");
    });
  });
  it("looks up only the submitted time in this student's interview and keeps its meeting instant", async () => {
    await expect(respond("later-slot")).rejects.toThrow("redirect");
    expect(db.interview.mock.calls[0][0]).toMatchObject({
      where: {
        id: "request",
        application: {
          studentProfileId: "owner",
          opportunity: {
            visibility: "PUBLIC_DIRECTORY",
            organization: { isSystemPlaceholder: false },
          },
        },
      },
      select: {
        proposedSlots: {
          where: { id: "later-slot" },
          take: 1,
          select: { id: true, startsAt: true },
        },
      },
    });
    expect(db.save.mock.calls[0][0]).toMatchObject({
      where: { id: "request" },
      data: {
        scheduledAt: startsAt,
        status: "SCHEDULED",
        selectedSlotId: "later-slot",
      },
    });
    expect(db.clear).toHaveBeenCalledWith({
      where: { interviewRequestId: "request" },
      data: { selected: false },
    });
    expect(db.notifications).toHaveBeenCalledWith(
      ["member"],
      expect.objectContaining({ title: "Interview response received" }),
    );
    expect(db.redirect).toHaveBeenCalledWith(path);
  });
  it("does not schedule, notify or audit when the interview or submitted slot belongs elsewhere", async () => {
    db.interview
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...interview, proposedSlots: [] });
    await expect(respond("foreign")).rejects.toThrow("redirect");
    await expect(respond("foreign")).rejects.toThrow("redirect");
    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.notifications).not.toHaveBeenCalled();
    expect(db.audit).not.toHaveBeenCalled();
  });
  it("retains the no-slot decline flow", async () => {
    db.interview.mockResolvedValue({ ...interview, proposedSlots: [] });
    await expect(respond("", "decline")).rejects.toThrow("redirect");
    expect(db.save.mock.calls[0][0]).toMatchObject({
      data: { scheduledAt: null, status: "DECLINED", selectedSlotId: null },
    });
    expect(db.slot).not.toHaveBeenCalled();
  });
});
