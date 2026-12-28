import { describe, expect, it } from "vitest";

import {
  buildStudentReminderCandidates,
  watchSnapshot,
} from "@/lib/notifications/student-reminder-rules";

const enabledPreference = {
  deadlineAlertsEnabled: true,
  interviewReminderEnabled: true,
  openingAlertsEnabled: true,
  outcomeReminderEnabled: true,
  recommendationReminderEnabled: true,
  taskReminderEnabled: true,
};

function application() {
  return {
    id: "application-1",
    opportunity: {
      availabilityStatus: "OPEN",
      deadline: new Date("2026-07-27T00:00:00.000Z"),
      id: "opportunity-1",
      opensAt: new Date("2026-07-14T00:00:00.000Z"),
      title: "Hospital Program",
    },
    status: "PREPARING",
    targetDeadline: new Date("2026-07-20T00:00:00.000Z"),
    tasks: [
      {
        dueAt: new Date("2026-07-12T00:00:00.000Z"),
        id: "task-overdue",
        required: true,
        status: "NOT_STARTED",
        type: "PREPARE_ESSAY",
      },
      {
        dueAt: new Date("2026-07-20T00:00:00.000Z"),
        id: "task-recommendation",
        required: true,
        status: "NOT_STARTED",
        type: "REQUEST_RECOMMENDATION",
      },
    ],
  };
}

describe("student reminder rules", () => {
  it.each([14, 7, 3, 1])(
    "creates the %i-day official deadline offset",
    (offset) => {
      const deadline = new Date("2026-07-13T00:00:00.000Z");
      deadline.setUTCDate(deadline.getUTCDate() + offset);
      const app = {
        ...application(),
        opportunity: {
          ...application().opportunity,
          deadline,
          opensAt: null,
        },
        targetDeadline: null,
        tasks: [],
      };
      const reminders = buildStudentReminderCandidates({
        applications: [app],
        now: new Date("2026-07-13T16:00:00.000Z"),
        preference: enabledPreference,
        savedOpportunities: [],
        timezone: "America/Chicago",
        userId: "user-1",
      });
      expect(
        reminders.filter((item) => item.type === "APPLICATION_DEADLINE"),
      ).toHaveLength(1);
      expect(
        reminders.find((item) => item.type === "APPLICATION_DEADLINE")
          ?.deduplicationKey,
      ).toContain(`D${offset}`);
    },
  );

  it("creates deterministic deadline, target, task, recommendation, and opening reminders", () => {
    const input = {
      applications: [application()],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    };
    const first = buildStudentReminderCandidates(input);
    const second = buildStudentReminderCandidates(input);
    expect(first.map((item) => item.type)).toEqual(
      expect.arrayContaining([
        "APPLICATION_DEADLINE",
        "INTERNAL_TARGET_DEADLINE",
        "TASK_OVERDUE",
        "RECOMMENDATION_REQUEST",
        "OPPORTUNITY_OPENING_SOON",
      ]),
    );
    expect(first.map((item) => item.deduplicationKey)).toEqual(
      second.map((item) => item.deduplicationKey),
    );
    expect(new Set(first.map((item) => item.deduplicationKey)).size).toBe(
      first.length,
    );
    expect(
      first.find((item) => item.type === "TASK_OVERDUE")?.actionUrl,
    ).toContain("#task-task-overdue");
  });

  it("suppresses public dates after a program ends while keeping private targets and tasks", () => {
    const now = new Date("2026-07-13T16:00Z");
    const program = {
      ...application().opportunity,
      endsAt: new Date("2026-07-12T23:59:59.999Z"),
    };
    const reminders = buildStudentReminderCandidates({
      applications: [{ ...application(), opportunity: program }],
      now,
      preference: { ...enabledPreference, savedChangesEnabled: true },
      savedOpportunities: [
        {
          followReopening: true,
          opportunity: { ...program, id: "saved" },
          watchSnapshot: "v1|ACTIVE|OPEN|0|0|Paid",
        },
      ],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    const types = reminders.map((item) => item.type);
    expect(types).not.toContain("OPPORTUNITY_OPENING_SOON");
    expect(types).not.toContain("APPLICATION_DEADLINE");
    expect(types).toEqual(
      expect.arrayContaining([
        "TASK_OVERDUE",
        "INTERNAL_TARGET_DEADLINE",
        "SAVED_CHANGE",
      ]),
    );
    expect(watchSnapshot(program, now)).toMatch(/^v1\|CLOSED\|/);
    expect(
      watchSnapshot({ ...program, endsAt: new Date("2026-07-13T00:00Z") }, now),
    ).toMatch(/^v1\|SCHEDULED\|/);
  });
  it("respects topic preferences", () => {
    const reminders = buildStudentReminderCandidates({
      applications: [application()],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: {
        deadlineAlertsEnabled: false,
        interviewReminderEnabled: false,
        openingAlertsEnabled: false,
        outcomeReminderEnabled: false,
        recommendationReminderEnabled: false,
        taskReminderEnabled: false,
      },
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(reminders).toEqual([]);
  });

  it("deduplicates an opened opportunity followed through two sources", () => {
    const app = application();
    app.opportunity.opensAt = new Date("2026-07-13T00:00:00.000Z");
    const reminders = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [
        { followReopening: true, opportunity: app.opportunity },
      ],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(
      reminders.filter((item) => item.type === "OPPORTUNITY_OPENED"),
    ).toHaveLength(1);
  });

  it("does not announce an opening after its local opening day", () => {
    const app = application();
    app.opportunity.opensAt = new Date("2026-07-12T00:00:00.000Z");
    const reminders = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(
      reminders.filter((item) => item.type === "OPPORTUNITY_OPENED"),
    ).toHaveLength(0);
  });

  it.each([
    ["OPEN", "2026-07-13T20:00:00Z", "2026-07-13T16:00:00Z"],
    ["ROLLING", "2026-07-13T20:00:00Z", "2026-07-13T16:00:00Z"],
    ["OPENING_SOON", "2026-07-13T00:00:00Z", "2026-07-13T16:00:00Z"],
    ["OPENING_SOON", "2026-07-14T00:00:00Z", "2026-07-14T01:00:00Z"],
    ["CLOSED", "2026-07-14T00:00:00Z", "2026-07-13T16:00:00Z"],
  ])(
    "avoids premature or stale alerts for %s at %s as of %s",
    (availabilityStatus, opensAt, now) => {
      const app = application();
      app.opportunity.availabilityStatus = availabilityStatus;
      app.opportunity.opensAt = new Date(opensAt);
      const reminders = buildStudentReminderCandidates({
        applications: [app],
        now: new Date(now),
        preference: enabledPreference,
        savedOpportunities: [
          { followReopening: true, opportunity: app.opportunity },
        ],
        timezone: "America/Chicago",
        userId: "user-1",
      });
      expect(
        reminders.filter((item) => item.type.startsWith("OPPORTUNITY_OPEN")),
      ).toHaveLength(0);
    },
  );

  it("creates a timezone-aware interview-tomorrow reminder", () => {
    const app = {
      ...application(),
      interviewRequests: [
        {
          id: "interview-1",
          scheduledAt: new Date("2026-07-15T00:30:00.000Z"),
          selectedSlot: null,
          status: "SCHEDULED",
        },
      ],
    };
    const reminders = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T23:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    const interview = reminders.find(
      (item) => item.type === "INTERVIEW_REMINDER",
    );
    expect(interview?.body).toContain("Jul 14, 2026, 7:30 PM");
    expect(interview?.deduplicationKey).toContain("interview-1");
  });

  it("does not remind about stale preparation tasks after submission", () => {
    const app = application();
    app.status = "SUBMITTED";
    const reminders = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(reminders.some((item) => item.type === "TASK_OVERDUE")).toBe(false);
  });

  it("uses the outcome preference for an optional structured outcome task", () => {
    const app = application();
    app.status = "SUBMITTED";
    app.tasks = [
      {
        dueAt: new Date("2026-07-13T00:00:00.000Z"),
        id: "task-outcome",
        required: false,
        status: "NOT_STARTED",
        type: "REPORT_OUTCOME",
      },
    ];
    const enabled = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: enabledPreference,
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(enabled.some((item) => item.type === "OUTCOME_REPORTING")).toBe(
      true,
    );

    const disabled = buildStudentReminderCandidates({
      applications: [app],
      now: new Date("2026-07-13T16:00:00.000Z"),
      preference: { ...enabledPreference, outcomeReminderEnabled: false },
      savedOpportunities: [],
      timezone: "America/Chicago",
      userId: "user-1",
    });
    expect(disabled.some((item) => item.type === "OUTCOME_REPORTING")).toBe(
      false,
    );
  });
});

describe("saved opportunity reminders", () => {
  const now = new Date("2026-07-13T16:00Z");
  const opportunity = {
    ...application().opportunity,
    opensAt: null,
    deadline: new Date(+now + 30 * 86400000),
  };
  const saved = { opportunity, followReopening: true };
  const input = {
    now,
    timezone: "UTC",
    userId: "student",
    applications: [],
    preference: {
      ...enabledPreference,
      deadlineDays: [30],
      savedChangesEnabled: true,
    },
    savedOpportunities: [saved],
  };
  it("honors the 30-day opt-in and replaces a save with its application", () => {
    const reminders = buildStudentReminderCandidates(input);
    expect(reminders.map((r) => r.type)).toEqual(["APPLICATION_DEADLINE"]);
    expect(
      buildStudentReminderCandidates({
        ...input,
        applications: [{ ...application(), opportunity, tasks: [] }],
      }).filter((r) => r.type === "APPLICATION_DEADLINE"),
    ).toHaveLength(1);
    expect(
      buildStudentReminderCandidates({
        ...input,
        preference: enabledPreference,
      }),
    ).toEqual([]);
  });
  it("detects a reopening without requiring a scheduled date", () => {
    const snapshot = watchSnapshot(
      { ...opportunity, availabilityStatus: "CLOSED" },
      now,
    );
    const reminders = buildStudentReminderCandidates({
      ...input,
      savedOpportunities: [{ ...saved, watchSnapshot: snapshot }],
    });
    expect(reminders.map((r) => r.type)).toContain("OPPORTUNITY_OPENED");
  });
  it("detects an actual fee change and ignores unchanged or uninitialized watches", () => {
    const snapshot = watchSnapshot({ ...opportunity, paidStatus: "Free" }, now);
    const changed = buildStudentReminderCandidates({
      ...input,
      savedOpportunities: [{ ...saved, watchSnapshot: snapshot }],
    });
    expect(changed.map((r) => r.type)).toContain("SAVED_CHANGE");
    expect(
      buildStudentReminderCandidates({
        ...input,
        savedOpportunities: [
          { ...saved, watchSnapshot: watchSnapshot(opportunity, now) },
        ],
      }),
    ).toEqual(buildStudentReminderCandidates(input));
  });
});
