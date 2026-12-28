import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import {
  persistStudentReminders,
  reminderCursorSql,
  reminderProfilesWithHistory,
  type ReminderInput,
} from "@/lib/jobs/student-reminder-batches";
import { defaultStudentNotificationPreferenceValues } from "@/lib/student/notification-preference-validation";

vi.mock("@/lib/db/prisma", () => ({ prisma: {} }));

const now = new Date("2027-02-01T12:00Z");
const input: ReminderInput = {
  studentProfileId: "mine",
  userId: "account",
  preference: defaultStudentNotificationPreferenceValues,
  now,
  discovery: null,
};
const opportunity = {
  id: "listing",
  title: "Clinic",
  availabilityStatus: "OPEN",
  deadline: null,
  opensAt: null,
  status: "PUBLISHED",
  verificationStatus: "VERIFIED",
};
const tracked = {
  ...opportunity,
  applicationId: "application",
  applicationStatus: "INTERVIEW",
  targetDeadline: null,
};
const tomorrow = new Date("2027-02-02");
function database(...pages: unknown[][]) {
  const read = vi.fn().mockResolvedValueOnce([{ id: "mine" }]);
  for (const rows of pages) read.mockResolvedValueOnce(rows);
  const write = vi.fn().mockResolvedValue(1);
  const create = vi
    .fn()
    .mockImplementation(async ({ data }) => ({ count: data.length }));
  const tx = {
    $queryRaw: read,
    $executeRaw: write,
    notification: { createMany: create },
  } as unknown as Prisma.TransactionClient;
  return { read, write, create, tx };
}

describe("student reminder source pages", () => {
  it("bounds the profile existence probe", async () => {
    const db = database();
    expect(await reminderProfilesWithHistory([], db.tx)).toEqual(new Set());
    expect(db.read).not.toHaveBeenCalled();
    expect(
      await reminderProfilesWithHistory(["mine", "another"], db.tx),
    ).toEqual(new Set(["mine"]));
    const [parts, ...args] = db.read.mock.calls[0];
    const query = Prisma.sql(parts, ...args);
    expect(query.values).toEqual([["mine", "another"]]);
    expect(query.text).toContain("EXISTS");
    await expect(
      reminderProfilesWithHistory(Array(101).fill("x"), db.tx),
    ).rejects.toThrow("bound");
    expect(db.read).toHaveBeenCalledOnce();
  });
  it("checks user and profile before opening a cursor", async () => {
    const db = database();
    db.read.mockReset().mockResolvedValueOnce([]);
    await expect(persistStudentReminders(db.tx, input)).rejects.toThrow(
      "account changed",
    );
    const [parts, ...args] = db.read.mock.calls[0];
    expect(Prisma.sql(parts, ...args).values).toEqual(["mine", "account"]);
    expect(db.write).not.toHaveBeenCalled();
    expect(db.create).not.toHaveBeenCalled();
  });
  it("preserves meeting suppression over a fetch boundary and resets it for the next application", async () => {
    const meeting = {
      ...tracked,
      kind: 1,
      source: "meeting",
      eventDate: new Date("2027-02-03T02:00Z"),
    };
    const task = {
      ...tracked,
      kind: 2,
      source: "prep",
      eventDate: tomorrow,
      taskType: "PREPARE_FOR_INTERVIEW",
      taskStatus: "NOT_STARTED",
      required: true,
    };
    const db = database(
      [
        { ...tracked, kind: 0, source: null },
        meeting,
        ...Array.from({ length: 126 }, (_, i) => ({
          ...task,
          source: "filler-" + i,
          taskType: "PREPARE_ESSAY",
        })),
      ],
      [
        task,
        { ...task, applicationId: "other-application", source: "other-prep" },
      ],
    );
    const result = await persistStudentReminders(db.tx, input);
    expect(result).toEqual({ created: 2, deduped: 0 });
    const candidates = db.create.mock.calls.flatMap(([arg]) => arg.data);
    expect(candidates.map((row) => row.applicationTaskId)).toEqual([
      null,
      "other-prep",
    ]);
    expect(
      candidates.every(
        (row) => row.type === "INTERVIEW_REMINDER" && row.userId === "account",
      ),
    ).toBe(true);
    expect(db.read.mock.calls[1][0][0]).toContain("FETCH FORWARD 128");
    expect(db.write.mock.calls.at(-1)?.[0][0]).toContain(
      "CLOSE student_reminders",
    );
  });
  it("keeps one deadline for a saved listing with an application and preserves dedup counts", async () => {
    const row = {
      ...tracked,
      kind: 0,
      source: "saved",
      applicationStatus: "DRAFT",
      deadline: tomorrow,
      watchSnapshot: null,
    };
    const db = database([row]);
    db.create.mockResolvedValueOnce({ count: 0 });
    expect(await persistStudentReminders(db.tx, input)).toEqual({
      created: 0,
      deduped: 1,
    });
    expect(db.create.mock.calls[0][0]).toMatchObject({
      skipDuplicates: true,
      data: [
        {
          applicationId: "application",
          type: "APPLICATION_DEADLINE",
          userId: "account",
        },
      ],
    });
  });
  it("updates only changed snapshots even when delivery is disabled", async () => {
    const row = {
      ...opportunity,
      kind: 0,
      applicationId: null,
      source: "saved",
      watchSnapshot: "previous",
      followReopening: true,
    };
    const db = database([row, { ...row, source: "second" }]);
    const result = await persistStudentReminders(db.tx, {
      ...input,
      preference: {
        ...input.preference,
        inAppEnabled: false,
        emailEnabled: false,
      },
    });
    expect(result).toEqual({ created: 0, deduped: 0 });
    expect(db.create).not.toHaveBeenCalled();
    const [parts, ...args] = db.write.mock.calls[1];
    const query = Prisma.sql(parts, ...args);
    expect(query.text).toContain('s."studentProfileId"=');
    expect(query.text).toContain('s."dismissedAt" IS NULL');
    expect(query.text).toContain("IS NOT DISTINCT FROM");
    expect(query.values).toEqual(
      expect.arrayContaining(["mine", "saved", "second", "previous"]),
    );
    expect(db.write).toHaveBeenCalledTimes(3);
  });
  it("keeps discovery when the last regular batch is exactly full", async () => {
    const records = Array.from({ length: 128 }, (_, i) => ({
      ...tracked,
      kind: 0,
      applicationId: String(i),
      source: null,
    }));
    const db = database(records, []);
    const discovery = {
      type: "DISCOVERY_MATCH",
      title: "New",
      body: "New",
      actionUrl: "/dashboard/student",
      opportunityId: "listing",
      applicationId: null,
      applicationTaskId: null,
      deduplicationKey: "new-key",
    } as const;
    await persistStudentReminders(db.tx, { ...input, discovery });
    expect(db.create).toHaveBeenCalledOnce();
    expect(db.create.mock.calls[0][0].data).toEqual([
      { ...discovery, userId: "account", dismissedAt: null },
    ]);
  });
  it("binds all scopes to one account and keeps sensitive fields out of reminders", () => {
    const query = reminderCursorSql("my-profile", true, true);
    expect(query.values.filter((v) => v === "my-profile")).toHaveLength(3);
    expect(query.text).not.toContain("my-profile");
    expect(query.text).toContain('slot."interviewRequestId"=i.id');
    expect(query.text).toContain('s."dismissedAt" IS NULL');
    expect(query.text).toContain('NOT org."isSystemPlaceholder"');
    expect(query.text).not.toMatch(
      /privateNotes|label|meetingLink|email|reviewerNotes/i,
    );
  });
});
