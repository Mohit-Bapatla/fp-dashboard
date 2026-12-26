// Direct server rendering with synthetic Clerk claims and inert actions. This
// suite does not establish an authenticated browser session or write records.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StudentApplicationsPage from "@/app/dashboard/student/applications/page";
import StudentEventsPage from "@/app/dashboard/student/events/page";
import StudentEventDetailPage from "@/app/dashboard/student/events/[eventId]/page";
import StudentPlacementRequestsPage from "@/app/dashboard/student/placement-requests/page";
import StudentTasksPage from "@/app/dashboard/student/tasks/page";

const db = vi.hoisted(() => ({
  auth: vi.fn(),
  sync: vi.fn(),
  profile: vi.fn(),
  applications: vi.fn(),
  tasks: vi.fn(),
  comments: vi.fn(),
  options: vi.fn(),
  events: vi.fn(),
  event: vi.fn(),
  placement: vi.fn(),
}));
vi.mock("@/lib/student/activity-pages", () => ({
  readStudentEvents: db.events,
  readStudentPlacementRequests: db.placement,
}));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { programEvent: { findFirst: db.event } },
}));
vi.mock("@/app/dashboard/events/actions", () => ({
  cancelProgramEventRegistration: vi.fn(),
  registerForProgramEvent: vi.fn(),
}));
vi.mock("@clerk/nextjs/server", () => ({ auth: db.auth }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));
vi.mock("@/lib/auth/user-sync", () => ({ syncCurrentUserFromClerk: db.sync }));
vi.mock("@/lib/student/profile", () => ({
  getCurrentStudentProfile: db.profile,
}));
vi.mock("@/lib/student/application-pages", () => ({
  readStudentApplicationPage: db.applications,
}));
vi.mock("@/lib/student/task-page", () => ({ readStudentTaskPage: db.tasks }));
vi.mock("@/lib/student/workspace-options", () => ({
  readWorkspaceOptions: db.options,
  workspaceViewer: () => "reader",
}));
vi.mock("@/lib/student/notification-preferences", () => ({
  getStudentNotificationPreference: () => ({ timezone: "America/Chicago" }),
}));
vi.mock("@/lib/comments/record-comments", () => ({
  getRecordCommentLookup: db.comments,
}));
vi.mock("@/app/dashboard/student/applications/actions", () => ({
  withdrawStudentApplication: vi.fn(),
}));
vi.mock("@/app/dashboard/student/tasks/actions", () => ({
  createStudentCustomApplicationTask: vi.fn(),
  updateStudentApplicationTaskStatus: vi.fn(),
  deleteStudentCustomApplicationTask: vi.fn(),
  updateStudentCustomApplicationTask: vi.fn(),
}));
vi.mock("@/app/dashboard/student/workspace-options", () => ({
  findWorkspaceOptions: vi.fn(),
}));
vi.mock("@/app/dashboard/comments/actions", () => ({
  addRecordComment: vi.fn(),
}));
vi.mock("@/app/dashboard/comments/history", () => ({
  readCommentHistory: vi.fn(),
}));
vi.mock("@/app/dashboard/feedback/actions", () => ({
  submitFeedback: vi.fn(),
}));
vi.mock("@/app/dashboard/interviews/actions", () => ({
  respondToInterviewRequest: vi.fn(),
}));
vi.mock("@/app/dashboard/onboarding/actions", () => ({
  submitOnboardingItemConfirmation: vi.fn(),
}));
vi.mock("@/app/dashboard/service-hours/actions", () => ({
  upsertPartnerServiceHours: vi.fn(),
  updateCertificateStatus: vi.fn(),
}));

const student = {
  id: "user",
  studentProfile: {
    id: "owner",
    school: "School",
    gradeYear: "HS_12",
    city: "Austin",
    state: "TX",
    country: "USA",
    interestedSpecialties: ["Health"],
    opportunityTypes: ["RESEARCH"],
    availability: ["Weekends"],
    careerGoals: "Private profile notes",
  },
};
const date = new Date("2028-01-01T00:00:00Z");
const page = { page: 2, totalCount: 17, totalPages: 3, skip: 8 };
const card = {
  id: "mine",
  status: "ACCEPTED",
  statement: "Statement",
  progress: { percent: 25, requiredTotal: 4, completedRequired: 1 },
  submittedAt: date,
  createdAt: date,
  opportunity: {
    id: "listing",
    title: "Healing Arts",
    organization: { name: "Lab" },
    visibility: "PUBLIC_DIRECTORY",
    deadline: null,
  },
  resume: { fileName: "selected.pdf" },
  feedback: null,
  panels: {
    onboarding: page,
    hours: page,
    interviews: { ...page, totalCount: 8 },
    slots: new Map([["meeting", page]]),
    totalHours: 28,
  },
  onboardingItems: [
    {
      id: "requirement",
      title: "Site visit",
      status: "NOT_STARTED",
      required: true,
    },
  ],
  serviceHourRecords: [
    {
      id: "hours",
      verificationStatus: "PENDING",
      certificateStatus: "NOT_REQUESTED",
      hours: 2,
      verifiedAt: null,
    },
  ],
  interviewRequests: [
    {
      id: "meeting",
      status: "REQUESTED",
      proposedSlots: [
        { id: "slot-15", startsAt: date, endsAt: date, selected: false },
      ],
    },
  ],
};
const renderApplications = async (params: Record<string, string>) =>
  renderToStaticMarkup(
    await StudentApplicationsPage({ searchParams: Promise.resolve(params) }),
  );
const renderTasks = async (params: Record<string, string>) =>
  renderToStaticMarkup(
    await StudentTasksPage({ searchParams: Promise.resolve(params) }),
  );

describe("student server-rendered workspace controls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.auth.mockResolvedValue({
      userId: "session",
      sessionClaims: { metadata: { role: "STUDENT" } },
    });
    db.profile.mockResolvedValue(student);
    db.applications.mockResolvedValue({
      applications: [card],
      statuses: [
        { status: "ACCEPTED", _count: { _all: 43 } },
        { status: "WITHDRAWN", _count: { _all: 2 } },
      ],
      list: { page: 2, totalCount: 43, totalPages: 3 },
    });
    db.comments.mockResolvedValue(() => ({
      allowedVisibilities: ["STUDENT_VISIBLE"],
      comments: [],
    }));
    const selected = { id: "mine", label: "Healing Arts" };
    db.options.mockResolvedValue({
      items: [selected],
      selected,
      hasNext: true,
      page: 1,
    });
    db.tasks.mockResolvedValue({
      page: 2,
      totalPages: 3,
      totalCount: 55,
      totalTasks: 117,
      visible: 20,
      groups: {
        overdue: [],
        today: [],
        thisWeek: [],
        later: [
          {
            id: "task-2",
            applicationId: "mine",
            applicationStatus: "PREPARING",
            opportunityId: "listing",
            opportunityTitle: "Healing Arts",
            organizationName: "Lab",
            required: true,
            status: "BLOCKED",
            type: "CUSTOM",
            title: "Call team",
            dueAt: null,
            studentControlled: true,
            source: "STUDENT",
          },
        ],
        completed: [],
      },
    });
  });
  it("keeps filters, nested paging, correct totals and actions on later pages", async () => {
    const html = await renderApplications({
      view: "active",
      status: "ACCEPTED",
      page: "2",
      section: "interviews",
      application: "mine",
      sectionPage: "2",
      interview: "meeting",
      slotsPage: "2",
      returnTo: "https://example.invalid",
    });
    expect(db.applications.mock.calls[0][0]).toMatchObject({
      studentProfileId: "owner",
      userId: "user",
      statusScope: ["ACCEPTED"],
    });
    expect(html).toContain("<h1>Applications</h1>");
    for (const label of [
      "Application pages",
      "Interview pages",
      "Proposed time pages",
      "Service hour pages",
      "Onboarding pages",
    ])
      expect(html).toContain('aria-label="' + label + '"');
    expect(html).toContain("28 hours");
    expect(html).toContain('value="slot-15"');
    expect(html).toContain("8 requests");
    expect(html).toContain("Site visit");
    expect(html).toContain("selected.pdf");
    expect(html).toContain("Comments and feedback");
    expect(html).toContain(
      "view=active&amp;status=ACCEPTED&amp;page=3#application-results",
    );
    expect(html).toContain(
      "sectionPage=2&amp;interview=meeting&amp;slotsPage=2",
    );
    expect(html).not.toMatch(
      /example.invalid|Private profile notes|Withdraw application/,
    );
  });
  it("retains withdraw controls and discards foreign or forged navigation", async () => {
    db.applications.mockResolvedValueOnce({
      applications: [{ ...card, status: "SUBMITTED" }],
      statuses: [],
      list: { page: 1, totalCount: 1, totalPages: 1 },
    });
    const html = await renderApplications({
      view: "active",
      status: "SUBMITTED",
      section: "hours",
      application: "foreign",
      sectionPage: "99",
    });
    expect(html).toContain("Withdraw application");
    expect(html).not.toContain("application=foreign");
    expect(html).not.toContain("Service hours and certificate");
  });
  it("renders private task controls and applies the requested filter across pages", async () => {
    const html = await renderTasks({
      type: "CUSTOM",
      due: "LATER",
      completion: "BLOCKED",
      applicationId: "mine",
      page: "2",
    });
    expect(db.tasks.mock.calls[0][0]).toMatchObject({
      studentProfileId: "owner",
      page: 2,
      timezone: "America/Chicago",
      filters: {
        applicationId: "mine",
        type: "CUSTOM",
        due: "LATER",
        completion: "BLOCKED",
      },
    });
    expect(html).toContain("20 of 55 matching");
    expect(html).toContain("117 total tasks");
    expect(html).toContain("Call team");
    expect(html).toContain('aria-label="Task pages"');
    expect(html).toContain("completion=BLOCKED&amp;page=3#task-results");
    expect(html).toContain("Add private task");
    expect(html).toContain("Search applications");
    expect(html).not.toContain("No tasks in this section");
  });
  it("blocks a cross-role request before syncing or reading private data", async () => {
    db.auth.mockResolvedValue({
      userId: "partner",
      sessionClaims: { metadata: { role: "PARTNER" } },
    });
    await expect(renderTasks({})).rejects.toThrow("/dashboard");
    await expect(renderApplications({})).rejects.toThrow("/dashboard");
    expect(db.sync).not.toHaveBeenCalled();
    expect(db.profile).not.toHaveBeenCalled();
    expect(db.applications).not.toHaveBeenCalled();
    expect(db.tasks).not.toHaveBeenCalled();
  });
  it("keeps incomplete profiles out of all private lists", async () => {
    db.profile.mockResolvedValue({ id: "u", studentProfile: null });
    expect(await renderTasks({})).toContain("Go to onboarding");
    expect(await renderApplications({})).toContain("Go to onboarding");
    expect(db.applications).not.toHaveBeenCalled();
    expect(db.tasks).not.toHaveBeenCalled();
  });
  it("retains the event page after registration changes and labels real capacity", async () => {
    const event = {
      id: "weekend",
      title: "Site orientation",
      description: "Visit the lab",
      location: "Local clinic",
      eventType: "OTHER",
      status: "PUBLISHED",
      startAt: new Date("2099-03-15T09:00Z"),
      registrationDeadline: null,
      capacity: 8,
      occupied: 5,
      registrationId: "owned",
      registrationStatus: "WAITLISTED",
    };
    db.events.mockResolvedValue({
      events: [event],
      pagination: { ...page, totalCount: 43 },
      upcomingCount: 25,
      registeredCount: 4,
    });
    const html = renderToStaticMarkup(
      await StudentEventsPage({ searchParams: Promise.resolve({ page: "2" }) }),
    );
    expect(db.events).toHaveBeenCalledWith("owner", "2", expect.any(Date));
    expect(html).toContain("5/8");
    expect(html).toContain("Cancel registration");
    expect(html).toContain('value="/dashboard/student/events?page=2"');
    expect(html).toContain('aria-label="Event pages"');
    expect(html).toContain("events?page=3#event-results");
    db.profile.mockResolvedValueOnce({ studentProfile: null });
    db.event.mockResolvedValue({
      ...event,
      registrations: [],
      _count: { registrations: 5 },
      speakerNames: [],
    });
    const detail = renderToStaticMarkup(
      await StudentEventDetailPage({
        params: Promise.resolve({ eventId: "weekend" }),
      }),
    );
    expect(db.event.mock.calls[0][0].include.registrations.where).toEqual({
      id: { in: [] },
    });
    expect(detail).toContain("Complete profile to register");
    expect(detail).not.toContain("Cancel registration");
  });
  it("keeps placement feedback scoped to the signed-in account and current page", async () => {
    db.placement.mockResolvedValue({
      pagination: { ...page, totalCount: 43 },
      activeCount: 33,
      closedCount: 10,
      requests: [
        {
          id: "request",
          title: "Mentor search",
          availability: ["Weekend"],
          requestedOpportunityTypes: ["RESEARCH"],
          requestedSpecialties: ["Health"],
          status: "PLACED",
          priority: "NORMAL",
          createdAt: date,
          updatedAt: date,
          feedback: { rating: 5, notes: "Helpful placement" },
        },
      ],
    });
    const html = renderToStaticMarkup(
      await StudentPlacementRequestsPage({
        searchParams: Promise.resolve({ page: "2" }),
      }),
    );
    expect(db.placement).toHaveBeenCalledWith("owner", "user", "2");
    expect(html).toContain("Helpful placement");
    expect(html).toContain(
      'value="/dashboard/student/placement-requests?page=2"',
    );
    expect(html).toContain('aria-label="Placement request pages"');
    expect(html).toContain("placement-requests?page=3#request-results");
  });
});
