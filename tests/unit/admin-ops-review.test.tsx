import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { EventRegistrants } from "@/app/dashboard/events/event-registrants";
import { SponsorshipAmountField } from "@/app/dashboard/sponsorships/amount-field";
import {
  PlacementRequestQueue,
  PlacementStaffOptions,
  type PlacementRequestQueueItem,
} from "@/components/placement-requests/placement-request-queue";
import { dollarsToCents } from "@/lib/sponsorships/sponsorships";

const unexpectedAction = vi.hoisted(() => () => {
  throw new Error("Presentation tests must never dispatch a mutation");
});
vi.mock("@/app/dashboard/placement-requests/actions", () => ({
  updatePlacementRequestStatus: unexpectedAction,
  assignPlacementRequest: unexpectedAction,
  updatePlacementRequestPriority: unexpectedAction,
  updatePlacementRequestNotes: unexpectedAction,
}));
vi.mock("@/app/dashboard/feedback/actions", () => ({
  submitFeedback: unexpectedAction,
}));
vi.mock("@/app/dashboard/comments/actions", () => ({
  addRecordComment: unexpectedAction,
}));

const user = {
  firstName: "Avery",
  lastName: "Example",
  email: "avery@example.invalid",
};

describe("operational decisions", () => {
  it("distinguishes staff with identical names while preserving each assignment ID", () => {
    const markup = render(
      <select>
        <PlacementStaffOptions
          staffUsers={[
            { ...user, id: "first" },
            { ...user, id: "second", email: "alternate@example.invalid" },
            {
              ...user,
              id: "third",
              firstName: "Drew",
              email: "drew@example.invalid",
            },
          ]}
        />
      </select>,
    );
    expect(markup).toContain(
      'value="first">Avery Example (avery@example.invalid)',
    );
    expect(markup).toContain(
      'value="second">Avery Example (alternate@example.invalid)',
    );
    expect(markup).toContain('value="third">Drew Example</option>');
  });

  it.each(["admin", "staff"])(
    "identifies the student and event before either %s attendance decision",
    (role) => {
      const path = `/dashboard/${role}/events`;
      const markup = render(
        <EventRegistrants
          eventTitle="Science workshop"
          registrations={[
            {
              id: "example-registration",
              status: "WAITLISTED",
              studentProfile: { user },
            },
          ]}
          redirectTo={path}
          updateAttendance={unexpectedAction}
        />,
      );
      expect(markup).toContain('aria-label="Registrants for Science workshop"');
      expect(markup).toContain(
        'name="registrationId" value="example-registration"',
      );
      expect(markup).toContain(`name="redirectTo" value="${path}"`);
      expect(markup.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
      const dialogs = markup.match(/<dialog[\s\S]*?<\/dialog>/g) ?? [];
      expect(dialogs).toHaveLength(2);
      for (const dialog of dialogs) {
        expect(dialog).toContain("Avery Example");
        expect(dialog).toContain(user.email);
        expect(dialog).toContain("Science workshop");
        expect(dialog).toContain("Waitlisted");
        expect(dialog).toContain("notifies the student");
      }
      for (const [index, status] of ["ATTENDED", "NO_SHOW"].entries()) {
        const submit = dialogs[index].match(
          /<button [^>]*type="submit"[^>]*>/,
        )?.[0];
        expect(submit).toContain('name="status"');
        expect(submit).toContain(`value="${status}"`);
        expect(submit).toContain("disabled");
      }
      expect(markup).toContain("Pending approval");
      expect(markup).toContain("Not requested");
    },
  );

  it("explains the effects of placement status and assignment decisions independently", () => {
    const request: PlacementRequestQueueItem = {
      id: "example-request",
      title: "Laboratory placement",
      status: "NEW",
      priority: "HIGH",
      assignedStaff: null,
      assignedStaffId: null,
      availability: [],
      createdAt: new Date(0),
      updatedAt: new Date(0),
      description: null,
      locationPreference: null,
      notes: null,
      remotePreference: null,
      requestedOpportunityTypes: [],
      requestedSpecialties: [],
      urgency: null,
      studentProfile: {
        school: null,
        gradeYear: null,
        city: null,
        state: null,
        country: null,
        resumes: [],
        user,
      },
      commentThread: { allowedVisibilities: [], comments: [] },
      matchQualityFeedback: null,
      placementDifficultyFeedback: null,
    };
    const markup = render(
      <PlacementRequestQueue
        requests={[request]}
        redirectTo="/dashboard/admin/placement-requests?priority=HIGH"
        staffUsers={[]}
      />,
    );
    const dialogs = markup.match(/<dialog[\s\S]*?<\/dialog>/g);
    expect(dialogs).toHaveLength(2);
    expect(dialogs?.[0]).toContain("email");
    expect(dialogs?.[1]).toContain("Assigned");
    for (const dialog of dialogs ?? []) {
      expect(dialog).toContain("Avery Example");
      expect(dialog).toContain(request.title);
    }
    expect(markup).toContain('name="requestId" value="example-request"');
    expect(markup).toContain(
      'name="redirectTo" value="/dashboard/admin/placement-requests?priority=HIGH"',
    );
  });
});

describe("campaign goals and commitments", () => {
  it.each(["amount", "goalAmount"] as const)(
    "labels %s in dollars and round trips existing cents through the same parser as the action",
    (name) => {
      const create = render(<SponsorshipAmountField name={name} />);
      expect(create).toContain("USD");
      expect(create).toContain('value=""');
      expect(create).toContain('step="0.01"');
      expect(create).toContain('min="0"');
      for (const cents of [0, 1, 99, 100, 125050, 500000]) {
        const edit = render(
          <SponsorshipAmountField name={name} cents={cents} />,
        );
        expect(edit).toContain("USD");
        expect(edit).toContain(`name="${name}"`);
        const amount = edit.match(/value="([0-9]+\.[0-9]{2})"/)?.[1];
        expect(dollarsToCents(amount ?? "")).toBe(cents);
      }
    },
  );
});
