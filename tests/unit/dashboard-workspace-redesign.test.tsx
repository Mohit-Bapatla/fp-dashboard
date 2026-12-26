import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ContinueWorkspace } from "@/app/dashboard/student/home-content";
import { AdminOverview } from "@/components/dashboard/admin-overview";
import { PartnerOverview } from "@/components/dashboard/partner-overview";
import { StaffOverview } from "@/components/dashboard/staff-overview";
import { StudentPlanner } from "@/components/dashboard/student-planner";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { PartnerDashboardSummary } from "@/components/partner/partner-dashboard-summary";
import type { PartnerOpportunityListItem } from "@/components/partner/partner-opportunity-list";
import {
  ApplicationIndex,
  TrackerFilters,
} from "@/components/student/application-tracker";
import { ApplicationWorkspaceOverview } from "@/components/student/application-workspace-overview";

const deadline = new Date("2030-01-01T00:00:00.000Z");
const progress = {
  completedRequired: 1,
  requiredTotal: 2,
  percent: 50,
  usesLegacyFallback: false,
};
const workspace = {
  id: "entry",
  organizationName: "Example program",
  opportunity: {
    title: "Workshop",
    deadline,
    visibility: "STUDENT_PRIVATE" as const,
  },
  status: "PLANNING" as const,
  nextAction: null,
  progress,
};
const count = (status: string, n: number) => ({ status, _count: { _all: n } });
const listing: PartnerOpportunityListItem = {
  id: "program",
  title: "Workshop",
  type: "RESEARCH",
  status: "PUBLISHED",
  deadline,
  capacity: 5,
  updatedAt: deadline,
  organization: { name: "Example program" },
  _count: { applications: 2 },
};

describe("Student planning", () => {
  it("keeps dates and sources explicit across calendar years", () => {
    const markup = render(
      <StudentPlanner
        firstName="Avery"
        deadlines={[
          {
            id: "one",
            date: new Date("2029-12-31T00:00:00Z"),
            source: "Saved",
            title: "Panel",
            href: "/saved",
          },
          {
            id: "two",
            date: deadline,
            source: "Application",
            title: "Workshop",
            href: "/apply",
          },
        ]}
        tasks={[]}
      />,
    );
    expect(markup).toContain("Dec 31, 2029");
    expect(markup).toContain("Jan 1, 2030");
    expect(markup).toContain('href="#deadlines"');
    expect(markup).toContain('href="/saved"');
    expect(markup).toContain('href="/apply"');
  });
  it("offers a starting point without inventing a task or a deadline", () => {
    const markup = render(
      <StudentPlanner firstName={null} deadlines={[]} tasks={[]} />,
    );
    expect(markup).not.toContain('href="#deadlines"');
    expect(markup).toContain("No open tasks");
    expect(markup).toContain('href="/dashboard/student/opportunities"');
  });
  it("does not infer task completion from a temporarily missing next step", () => {
    const markup = render(<ContinueWorkspace recentWorkspace={workspace} />);
    expect(markup).not.toContain("All required tasks complete");
    expect(markup).not.toContain("Open next task");
    expect(markup).toContain("Private");
    expect(markup).toContain("Not verified");
    expect(markup).toContain('href="/dashboard/student/applications/entry"');
  });
  it("uses the calculated next action while retaining a direct link to the workspace", () => {
    const markup = render(
      <ContinueWorkspace
        recentWorkspace={{
          ...workspace,
          nextAction: {
            task: { title: "Review requirements" },
            href: "/dashboard/student/opportunities/program",
          },
        }}
      />,
    );
    expect(markup).toContain("Review requirements");
    expect(markup).toContain('href="/dashboard/student/opportunities/program"');
    expect(markup).toContain('href="/dashboard/student/applications/entry"');
  });
  it("keeps the official date visible when a personal target is missing", () => {
    const markup = render(
      <ApplicationWorkspaceOverview
        availability="Open now"
        officialDeadline={deadline}
        targetDeadline={null}
        progress={progress}
        nextAction={null}
      />,
    );
    expect(markup).toContain("Official deadline");
    expect(markup).toContain("Jan 1, 2030");
    expect(markup).toContain('href="#workspace-plan"');
    expect(markup).toContain("1 of 2 required tasks");
  });
  it("uses read-only record links for tracked work and decisions", () => {
    const markup = render(
      <ApplicationIndex
        applications={[
          workspace,
          { ...workspace, id: "submitted", status: "UNDER_REVIEW" },
          { ...workspace, id: "admitted", status: "ACCEPTED" },
          { ...workspace, id: "past", status: "WITHDRAWN" },
        ]}
      />,
    );
    for (const id of ["entry", "submitted", "admitted", "past"])
      expect(markup).toContain('href="#application-' + id + '"');
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("draggable");
    expect(markup.match(/% ready/g)).toHaveLength(1);
  });
  it("preserves the current server view when a status filter is cleared", () => {
    const markup = render(
      <TrackerFilters
        view="history"
        status="REJECTED"
        totals={{ active: 2, history: 3, all: 5 }}
      />,
    );
    expect(markup).toContain('name="view" value="history"');
    expect(markup).toContain(
      'href="/dashboard/student/applications?view=history"',
    );
    expect(markup).toContain('aria-current="page"');
  });
});

describe("Role-specific overviews", () => {
  it("distinguishes unavailable totals from a known empty queue", () => {
    const unavailable = render(
      <PartnerOverview
        applicationCount={null}
        statuses={null}
        opportunities={[]}
        organizationName="Example"
      />,
    );
    const empty = render(
      <PartnerOverview
        applicationCount={0}
        statuses={[]}
        opportunities={[]}
        organizationName="Example"
      />,
    );
    expect(unavailable).toContain("Unavailable");
    expect(unavailable).toContain("Listing totals are unavailable");
    expect(empty).not.toContain("Unavailable");
    expect(empty).toContain(">0</strong>");
    expect(empty).not.toContain("Continue draft");
  });
  it("gives an empty queue an explicit first draft action and keeps review for applicants", () => {
    const markup = render(
      <PartnerOverview
        organizationName="Example"
        opportunities={[]}
        statuses={[]}
        applicationCount={0}
        verificationStatus="VERIFIED"
      />,
    );
    expect(markup).toContain("Create your first draft");
    expect(markup).toContain("View applicants");
    expect(markup).not.toContain("Review applicants");
  });
  it("lowers the priority of draft actions during a verification suspension", () => {
    const markup = render(
      <PartnerOverview
        organizationName="Example"
        opportunities={[{ ...listing, status: "DRAFT", id: "draft" }]}
        statuses={null}
        applicationCount={null}
        verificationStatus="SUSPENDED"
      />,
    );
    expect(markup).not.toContain("New opportunity");
    expect(markup).not.toContain("Continue draft");
    expect(markup).toContain("New draft");
    expect(markup).toContain("/dashboard/partner/opportunities/draft/edit");
    expect(markup).toContain("View applicants");
  });
  it("offers a shortcut only for a recent editable listing", () => {
    const renderPartner = (opportunities: PartnerOpportunityListItem[]) =>
      render(
        <PartnerOverview
          organizationName="Example"
          applicationCount={2}
          statuses={null}
          opportunities={opportunities}
        />,
      );
    expect(renderPartner([listing])).not.toContain("Continue draft");
    const markup = renderPartner([
      listing,
      { ...listing, status: "DRAFT", id: "draft" },
    ]);
    expect(markup).toContain("Continue draft");
    expect(markup).toContain(
      'href="/dashboard/partner/opportunities/draft/edit"',
    );
    expect(markup).toContain(
      'href="/dashboard/partner/applicants?opportunityId=program"',
    );
  });
  it("gives a suspended organization a support route and its actual verification state", () => {
    const markup = render(
      <PartnerDashboardSummary
        organizationCount={1}
        organization={{
          name: "Example",
          verificationStatus: "SUSPENDED",
          status: "PAUSED",
          website: null,
          location: null,
          contactEmail: null,
          type: null,
          description: null,
          city: null,
          state: null,
          country: null,
          specialtyAreas: [],
        }}
      />,
    );
    expect(markup).toContain("verification suspended");
    expect(markup).toContain('href="/dashboard/support"');
    expect(markup).not.toContain("Verification pending");
  });
  it("separates personal assignments from team workload", () => {
    const markup = render(
      <StaffOverview
        placements={[]}
        tasks={[count("IN_PROGRESS", 24)]}
        contacts={7}
        partners={3}
        dueContacts={5}
        dueTasks={8}
        mine={[count("COMPLETED", 4), count("IN_PROGRESS", 1)]}
        myOverdue={1}
      />,
    );
    expect(markup).toContain("<strong>1</strong> open task");
    expect(markup).toContain("1 past due · 4 completed");
    expect(markup).toContain('href="/dashboard/staff/tasks?view=mine"');
  });
  it("routes moderators to the right queue and splits submitted and under-review applications", () => {
    const markup = render(
      <AdminOverview
        students={10}
        activeStudents={7}
        partners={2}
        unverifiedPartners={1}
        pendingCertificates={2}
        opportunities={[]}
        placements={[]}
        applications={[
          count("SUBMITTED", 3),
          count("UNDER_REVIEW", 5),
          count("ACCEPTED", 2),
        ]}
        submissions={{ current: 1, previous: 2 }}
        recentPartners={[]}
        recentOpportunities={[]}
        recentApplications={[]}
      />,
    );
    for (const link of [
      "applications?status=SUBMITTED",
      "applications?status=UNDER_REVIEW",
      "moderation#partners",
      "moderation#listings",
    ])
      expect(markup).toContain('href="/dashboard/admin/' + link + '"');
    expect(markup).toContain("8 awaiting a decision");
  });
});

describe("Review controls", () => {
  it("keeps a named resolution inert until confirmation", () => {
    const markup = render(
      <form>
        <SubmitAction
          name="resolution"
          value="REJECTED"
          pendingLabel="Saving…"
          review={{
            heading: "Reject this source?",
            subject: "Example program",
            confirm: "Reject source",
            destructive: true,
          }}
        >
          Reject source
        </SubmitAction>
      </form>,
    );
    expect(markup).toMatch(/<button type="button"[^>]+aria-haspopup="dialog"/);
    expect(markup).toContain("<dialog");
    const submit = markup.match(/<button type="submit"[^>]*>/)?.[0];
    expect(submit).toContain('name="resolution"');
    expect(submit).toContain('value="REJECTED"');
    expect(submit).toContain("disabled");
    expect(markup).toContain("Example program");
  });
});
