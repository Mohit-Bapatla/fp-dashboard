import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auditCreate: vi.fn(),
  storeInput: vi.fn(),
  active: vi.fn(),
  suggestions: vi.fn(),
  buildDigestEmail: vi.fn(),
  buildSummaryEmail: vi.fn(),
  getWeeklyPlan: vi.fn(),
  notificationCreateMany: vi.fn(),
  notificationFindFirst: vi.fn(),
  notificationFindMany: vi.fn(),
  notificationUpdateMany: vi.fn(),
  sendEmail: vi.fn(),
  studentFindMany: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    auditLog: { create: mocks.auditCreate },
    notification: {
      createMany: mocks.notificationCreateMany,
      findFirst: mocks.notificationFindFirst,
      findMany: mocks.notificationFindMany,
      updateMany: mocks.notificationUpdateMany,
    },
    studentProfile: { findMany: mocks.studentFindMany },
  },
}));
vi.mock("@/lib/email/resend", () => ({
  sendTransactionalEmail: mocks.sendEmail,
}));
vi.mock("@/lib/email/student-reminders", () => ({
  buildStudentReminderSummaryEmail: mocks.buildSummaryEmail,
  buildStudentWeeklyDigestEmail: mocks.buildDigestEmail,
}));
vi.mock("@/lib/matching/recommendations", () => ({
  getRecommendedOpportunities: mocks.suggestions,
}));
vi.mock("@/lib/jobs/student-reminder-batches", () => ({
  reminderProfilePageSize: 100,
  reminderProfilesWithHistory: mocks.active,
  storeStudentReminders: mocks.storeInput,
}));
vi.mock("@/lib/student/weekly-plan", () => ({
  getStudentWeeklyPlan: mocks.getWeeklyPlan,
}));

import { runStudentReminderWorkflows } from "@/lib/jobs/student-reminders";

const student = {
  applications: [],
  id: "profile-1",
  notificationPreference: {
    deadlineAlertsEnabled: true,
    emailEnabled: true,
    inAppEnabled: true,
    interviewReminderEnabled: true,
    openingAlertsEnabled: true,
    outcomeReminderEnabled: true,
    quietHoursEnd: null,
    quietHoursStart: null,
    recommendationReminderEnabled: true,
    taskReminderEnabled: true,
    timezone: "UTC",
    weeklyDigestEnabled: true,
  },
  savedOpportunities: [],
  user: {
    email: "student@example.com",
    firstName: "Student",
    id: "user-1",
  },
};

const ordinaryReminder = {
  actionUrl: "/dashboard/student/applications/application-1",
  applicationTask: null,
  body: "The deadline is in 14 days.",
  id: "ordinary-14-day",
  title: "Application deadline",
  type: "APPLICATION_DEADLINE",
};

describe("student reminder workflow delivery claims", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  beforeEach(() => {
    vi.stubEnv("STUDENT_REMINDER_EMAIL_ENABLED", "true");
    vi.clearAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    mocks.studentFindMany.mockResolvedValue([student]);
    mocks.storeInput.mockResolvedValue({ created: 0, deduped: 0 });
    mocks.active.mockResolvedValue(new Set(["profile-1"]));
    mocks.suggestions.mockResolvedValue([]);
    mocks.getWeeklyPlan.mockResolvedValue({ items: [{ id: "weekly-item" }] });
    mocks.notificationCreateMany.mockResolvedValue({ count: 0 });
    mocks.notificationUpdateMany.mockResolvedValue({ count: 1 });
    mocks.auditCreate.mockResolvedValue({ id: "audit-1" });
    mocks.buildDigestEmail.mockReturnValue({
      subject: "Weekly plan",
      text: "Weekly plan body",
    });
    mocks.buildSummaryEmail.mockReturnValue({
      subject: "Reminder summary",
      text: "Reminder summary body",
    });
    mocks.sendEmail.mockResolvedValue({ sent: true, skipped: false });
  });

  it("leaves ordinary reminders pending when a digest uses the run's email slot", async () => {
    mocks.notificationFindFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "digest-1" })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    mocks.notificationFindMany.mockResolvedValue([ordinaryReminder]);

    const digestRun = await runStudentReminderWorkflows({
      now: new Date("2026-07-13T12:00:00.000Z"),
    });

    expect(digestRun.emailsSent).toBe(1);
    expect(mocks.notificationFindMany).not.toHaveBeenCalled();
    expect(mocks.notificationUpdateMany).toHaveBeenCalledTimes(1);
    expect(mocks.notificationUpdateMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { emailedAt: null, id: "digest-1" },
      }),
    );

    const ordinaryRun = await runStudentReminderWorkflows({
      now: new Date("2026-07-14T12:00:00.000Z"),
    });

    expect(ordinaryRun.emailsSent).toBe(1);
    expect(mocks.notificationFindMany).toHaveBeenCalledTimes(1);
    expect(mocks.notificationUpdateMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: { emailedAt: null, id: { in: ["ordinary-14-day"] } },
      }),
    );
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
  });

  it("requires separate campaign approval even with email opted in", async () => {
    vi.stubEnv("STUDENT_REMINDER_EMAIL_ENABLED", "");
    await runStudentReminderWorkflows();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
  it("suppresses a second summary within 24 hours", async () => {
    mocks.notificationFindFirst.mockResolvedValueOnce({ id: "prior" });
    await runStudentReminderWorkflows();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
  it("logs failed delivery and releases the notification claim", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.notificationFindFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    mocks.notificationFindMany.mockResolvedValue([ordinaryReminder]);
    mocks.sendEmail.mockRejectedValueOnce(new Error("provider failure"));
    const result = await runStudentReminderWorkflows();
    expect(result.success).toBe(false);
    expect(mocks.auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "STUDENT_EMAIL_FAILED" }),
    });
    expect(mocks.notificationUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { emailedAt: null } }),
    );
  });
  it("omits contact fields when the campaign gate is closed and avoids nested histories", async () => {
    vi.stubEnv("STUDENT_REMINDER_EMAIL_ENABLED", "");
    mocks.storeInput.mockResolvedValueOnce({ created: 14, deduped: 9 });
    const run = await runStudentReminderWorkflows({
      now: new Date("2027-01-05T12:00:00Z"),
    });
    expect(run).toMatchObject({ notificationsCreated: 14, deduped: 9 });
    const { select, take } = mocks.studentFindMany.mock.calls[0][0];
    expect(take).toBe(100);
    expect(select).not.toHaveProperty("applications");
    expect(select).not.toHaveProperty("savedOpportunities");
    expect(select.user.select).toEqual({
      id: true,
      email: false,
      firstName: false,
    });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
  it("allows opt-in discovery even for users with no prior history", async () => {
    vi.stubEnv("STUDENT_REMINDER_EMAIL_ENABLED", "");
    mocks.active.mockResolvedValueOnce(new Set());
    mocks.studentFindMany.mockResolvedValueOnce([
      {
        ...student,
        notificationPreference: {
          ...student.notificationPreference,
          discoveryAlertsEnabled: true,
          emailEnabled: false,
        },
      },
    ]);
    mocks.suggestions.mockResolvedValueOnce([
      {
        opportunity: { id: "new", title: "Research" },
        match: { score: 50, reasons: ["Topic"] },
      },
    ]);
    await runStudentReminderWorkflows({
      now: new Date("2027-01-05T12:00:00Z"),
    });
    expect(mocks.storeInput).toHaveBeenCalledWith(
      expect.objectContaining({
        studentProfileId: "profile-1",
        userId: "user-1",
        discovery: expect.objectContaining({
          opportunityId: "new",
          type: "DISCOVERY_MATCH",
          deduplicationKey: "discovery-v1:user-1:2027-01-05",
        }),
      }),
    );
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
  it("keeps keyset paging and skips input cursors for pages of empty accounts", async () => {
    vi.stubEnv("STUDENT_REMINDER_EMAIL_ENABLED", "");
    mocks.active.mockResolvedValue(new Set());
    const page = Array.from({ length: 100 }, (_, i) => ({
      ...student,
      id: "test-" + String(i).padStart(3, "0"),
    }));
    mocks.studentFindMany
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce([{ ...student, id: "test-100" }]);
    const run = await runStudentReminderWorkflows({
      now: new Date("2027-01-05T12:00:00Z"),
    });
    expect(run.scannedStudents).toBe(101);
    expect(mocks.studentFindMany.mock.calls[1][0].where).toEqual({
      id: { gt: "test-099" },
    });
    expect(mocks.active.mock.calls.map(([ids]) => ids.length)).toEqual([
      100, 1,
    ]);
    expect(mocks.storeInput).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
});
