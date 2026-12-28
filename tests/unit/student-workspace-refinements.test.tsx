import { parseFragment, type DefaultTreeAdapterTypes } from "parse5";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { StudentWelcome } from "@/components/dashboard/welcome";
import { NotificationList } from "@/components/notifications/notification-list";
import {
  ApplicationOnboardingList,
  type ApplicationOnboardingItemView,
} from "@/components/onboarding/application-onboarding-list";
import { ServiceHourPanel } from "@/components/service-hours/service-hour-panel";
import { ExternalApplicationConfirmationForm } from "@/components/student/external-application-confirmation-form";
import { StudentApplicationForm } from "@/components/student/student-application-form";
import { StudentEventTime } from "@/components/student/student-event-time";
import { StudentNotificationPreferencesForm } from "@/components/student/student-notification-preferences-form";
import { StudentOnboardingForm } from "@/components/student/student-onboarding-form";
import { StudentTaskControls } from "@/components/student/student-task-controls";
import { defaultStudentNotificationPreferenceValues } from "@/lib/student/notification-preference-validation";
import { initialStudentOnboardingActionState } from "@/lib/student/onboarding-state";

// Render the actual controls without loading server actions or writing any data.
const { noSubmission } = vi.hoisted(() => ({
  noSubmission() {
    throw new Error("Unexpected form submission");
  },
}));
vi.mock(
  "@/app/dashboard/student/opportunities/[opportunityId]/apply/actions",
  () => ({
    submitStudentApplication: noSubmission,
    confirmExternalApplicationSubmission: noSubmission,
  }),
);
vi.mock("@/app/dashboard/student/tasks/actions", () => ({
  deleteStudentCustomApplicationTask: noSubmission,
  updateStudentCustomApplicationTask: noSubmission,
  updateStudentApplicationTaskStatus: noSubmission,
}));
vi.mock("@/app/dashboard/onboarding/actions", () => ({
  addOnboardingItem: noSubmission,
  reviewOnboardingItem: noSubmission,
  submitOnboardingItemConfirmation: noSubmission,
}));
vi.mock("@/app/dashboard/service-hours/actions", () => ({
  upsertPartnerServiceHours: noSubmission,
  updateCertificateStatus: noSubmission,
}));
vi.mock("@/app/dashboard/student/onboarding/actions", () => ({
  saveStudentProfile: noSubmission,
}));
vi.mock("@/app/dashboard/student/workspace-options", () => ({
  findWorkspaceOptions: noSubmission,
}));
vi.mock("@/app/dashboard/student/settings/notification-actions", () => ({
  updateStudentNotificationPreferences: noSubmission,
}));
vi.mock("@/app/dashboard/notifications/actions", () => ({
  dismissNotification: noSubmission,
  markAllNotificationsRead: noSubmission,
  markNotificationRead: noSubmission,
  openNotification: noSubmission,
}));

const instant = new Date("2031-01-07T23:30:00Z");
const tracker = {
  applicationId: "entry",
  redirectTo: "/dashboard/student/applications",
  mode: "student" as const,
};

describe("Student applications", () => {
  it("identifies the program, recipient and document in the final decision", () => {
    const markup = render(
      <StudentApplicationForm
        detailHref="/dashboard/student/opportunities/one"
        directoryQuery=""
        opportunityId="one"
        opportunityTitle="Health seminar"
        organizationName="Example College"
        resumeViewer="student"
        resumes={{
          items: [{ id: "file", label: "Draft.pdf", updatedAt: instant }],
          page: 1,
          hasNext: false,
          selected: null,
        }}
      />,
    );
    expect(markup).toContain(
      "Applying to <strong>Health seminar</strong> at <strong>Example College</strong>",
    );
    const dialog = markup.match(/<dialog[\s\S]*?<\/dialog>/)?.[0];
    expect(dialog).toContain("Health seminar · Example College");
    expect(dialog).toContain("Draft.pdf");
  });
  it("keeps external confirmation keyboard-accessible and requires an acknowledgment", () => {
    const markup = render(
      <ExternalApplicationConfirmationForm
        directoryQuery=""
        officialApplicationUrl="https://example.invalid/apply"
        opportunityId="one"
      />,
    );
    const box = markup.match(/<input [^>]*type="checkbox"[^>]*>/)?.[0];
    expect(box).toContain('required=""');
    expect(box).toContain('aria-describedby="external-confirmation-help"');
    expect(box).not.toContain("checked");
    expect(markup).toContain(
      'class="workspace-secondary" type="submit">Confirm external submission',
    );
  });
  it("separates first confirmations, updates and locked items", () => {
    const item: ApplicationOnboardingItemView = {
      id: "one",
      title: "Orientation",
      description: null,
      completedAt: null,
      required: true,
      reviewedAt: null,
      reviewerNotes: null,
      status: "NOT_STARTED",
      studentNotes: null,
      submittedAt: null,
    };
    const markup = render(
      <ApplicationOnboardingList
        {...tracker}
        items={[
          item,
          {
            ...item,
            id: "two",
            status: "SUBMITTED",
            submittedAt: instant,
            studentNotes: "Tuesday",
          },
          { ...item, id: "three", status: "WAIVED" },
          { ...item, id: "four", status: "APPROVED" },
        ]}
      />,
    );
    expect(markup.match(/name="itemId"/g)).toHaveLength(2);
    expect(markup.match(/>Submit confirmation</g)).toHaveLength(1);
    expect(markup).toContain("Update confirmation");
    expect(markup).toContain("Send updated confirmation");
    expect(markup).toContain("This replaces the notes you sent for this step.");
    expect(markup).not.toContain("status metadata");
  });
  it("distinguishes recorded hours from verification or an issued certificate", () => {
    const markup = render(
      <ServiceHourPanel
        {...tracker}
        records={[
          {
            certificateNotes: null,
            certificateStatus: "NOT_REQUESTED",
            description: null,
            hours: 1,
            id: "one",
            verificationNotes: null,
            verificationStatus: "PENDING",
            verifiedAt: null,
          },
        ]}
      />,
    );
    expect(markup).toContain("1 hour recorded");
    expect(markup).toContain("Not Requested");
    expect(markup).toContain("No verification date recorded");
    expect(markup).not.toContain("Certificate v1");
  });
});

describe("Service hour decisions", () => {
  const record = {
    certificateNotes: null,
    certificateStatus: "APPROVED" as const,
    description: null,
    hours: 1,
    id: "one",
    verificationNotes: null,
    verificationStatus: "PENDING" as const,
    verifiedAt: null,
  };

  it.each(["admin", "partner"] as const)(
    "shows the subject and notification effect to the %s before confirming",
    (mode) => {
      const markup = render(
        <ServiceHourPanel
          {...tracker}
          mode={mode}
          subject="Sample student · Mentoring"
          records={[record]}
        />,
      );
      expect(markup).toContain("Sample student · Mentoring");
      expect(markup).toContain("1 hour");
      expect(markup).toContain("No verification date recorded");
      expect(markup).toContain("student will receive a notification");
      expect(markup).toContain('aria-haspopup="dialog"');
      expect(markup).toContain('name="recordId" value="one"');
      expect(markup).not.toContain("Certificate v1");
      if (mode === "partner") {
        expect(markup).toContain("Replace the latest entry?");
        expect(markup).toContain('name="verify"');
        expect(markup).not.toContain('name="certificateStatus"');
      } else {
        expect(markup).toContain("Update certificate status?");
        expect(markup).toContain('name="certificateStatus"');
        expect(markup).not.toContain('name="verify"');
      }
    },
  );
});

describe("Student tasks", () => {
  const task = {
    title: "Prepare notes",
    taskId: "one",
    completionRequiresApplicationAction: false,
    customTaskEditable: false,
    required: true,
    description: null,
    dueAt: null,
  };
  it.each([
    ["NOT_STARTED", "Start"],
    ["BLOCKED", "Clear blocker"],
    ["IN_PROGRESS", "Complete"],
  ] as const)("prioritizes the next action when %s", (status, label) => {
    const markup = render(<StudentTaskControls {...task} status={status} />);
    expect(markup).toContain(
      'class="workspace-action" type="submit">' + label + "</button>",
    );
    expect(markup).toContain("<summary");
    expect(markup).not.toContain(">Skip<");
  });
  it("keeps optional actions available without allowing a generic submission", () => {
    const optional = render(
      <StudentTaskControls {...task} required={false} status="NOT_STARTED" />,
    );
    expect(optional).toContain(">Skip<");
    expect(optional).toContain(">Mark blocked<");
    expect(optional).toContain(">Complete<");
    const external = render(
      <StudentTaskControls
        {...task}
        completionRequiresApplicationAction
        status="IN_PROGRESS"
      />,
    );
    expect(external).toContain(">Mark blocked<");
    expect(external).not.toContain(">Complete<");
    const submitted = render(
      <StudentTaskControls
        {...task}
        completionRequiresApplicationAction
        status="COMPLETE"
      />,
    );
    expect(submitted).not.toContain("<button");
  });
});

function findHeading(node: DefaultTreeAdapterTypes.Node): string | undefined {
  if ("tagName" in node && node.tagName === "h1") {
    function textContent(child: DefaultTreeAdapterTypes.Node): string {
      if ("value" in child) return child.value;
      if ("childNodes" in child)
        return child.childNodes.map(textContent).join("");
      return "";
    }
    return textContent(node);
  }
  if ("childNodes" in node) {
    for (const child of node.childNodes) {
      const heading = findHeading(child);
      if (heading !== undefined) return heading;
    }
  }
}

describe("Starting out, settings and updates", () => {
  it("offers distinct profile actions to new and returning students", () => {
    for (const hasProfile of [false, true]) {
      const title = findHeading(
        parseFragment(render(<StudentWelcome hasProfile={hasProfile} />)),
      );
      expect(title).toBe(
        hasProfile
          ? "Student dashboard · Finish your profile"
          : "Student dashboard · Find your first opportunity",
      );
    }
    expect(render(<StudentWelcome hasProfile={false} />)).toContain(
      "Create my profile",
    );
    expect(render(<StudentWelcome hasProfile />)).toContain(
      "Continue my profile",
    );
  });
  it("keeps chosen specialties available outside the initial suggestions", () => {
    const markup = render(
      <StudentOnboardingForm
        initialStep={2}
        initialState={{
          ...initialStudentOnboardingActionState,
          values: {
            ...initialStudentOnboardingActionState.values,
            interestedSpecialties: "Neurology, Respiratory health, Neurology",
          },
        }}
      />,
    );
    expect(markup).toContain("2 selected");
    expect(markup).toContain("Neurology</button>");
    expect(markup).toContain("Remove Respiratory Health");
    expect(markup).toContain("Optional preferences and skills");
  });
  it("explains the weekly email dependency and tells students how to unlock reminders", () => {
    const markup = render(
      <StudentNotificationPreferencesForm
        disabled
        values={defaultStudentNotificationPreferenceValues}
      />,
    );
    expect(markup).toContain('id="reminders-unavailable"');
    expect(markup).toContain('href="/dashboard/student/onboarding"');
    expect(markup).toContain(
      'aria-describedby="weeklyDigestEnabled-help reminders-unavailable"',
    );
    expect(markup.indexOf('name="weeklyDigestEnabled"')).toBeLessThan(
      markup.indexOf("Reminder topics"),
    );
    expect(markup).toContain("Your weekly plan requires email reminders.");
    expect(markup).toMatch(
      /Save <span[^>]*>reminder settings<\/span><\/span><\/button>/,
    );
  });
  it("uses an explicit server timezone and preserves the exact event instant", () => {
    const stamp = render(<StudentEventTime value={instant} />);
    expect(stamp).toContain(instant.toISOString());
    expect(stamp).toContain("11:30 PM UTC");
    expect(render(<StudentEventTime value={null} />)).toBe("Not set");
  });
  it("labels missing notification targets and keeps independent read controls", () => {
    const markup = render(
      <NotificationList
        notifications={[
          {
            id: "one",
            actionUrl: null,
            body: null,
            createdAt: instant,
            readAt: null,
            title: "Seminar",
            type: "UPDATE",
          },
        ]}
        totalCount={1}
        unreadCount={1}
      />,
    );
    expect(markup).toContain("No record linked to this update.");
    expect(markup).toContain('aria-label="Mark as read · Seminar"');
    expect(markup).toContain("Mark as read</button>");
    expect(markup).not.toContain('aria-label="Open Seminar"');
  });
});
