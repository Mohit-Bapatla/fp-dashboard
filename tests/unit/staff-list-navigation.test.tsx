import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  placementChoices,
  PlacementChoiceNavigation,
  staffListNavigation,
} from "@/app/dashboard/staff/list-navigation";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import {
  StaffOutreachTaskList,
  type StaffOutreachTaskItem,
} from "@/components/staff/staff-outreach-task-list";
import { getPageParam, getSearchTerm } from "@/lib/pagination";
import { getSafeStaffRedirect } from "@/lib/staff/crm-validation";

vi.mock("@/app/dashboard/staff/crm-actions", () => ({
  saveOutreachTask() {
    throw Error("Unexpected task submission");
  },
}));
vi.mock("@/app/dashboard/comments/actions", () => ({
  addRecordComment() {
    throw Error("Unexpected comment submission");
  },
}));

function links(html: string) {
  return Array.from(
    html.matchAll(/href="([^"]+)"/g),
    ([, href]) => new URL(href.replaceAll("&amp;", "&"), "https://example.org"),
  );
}

describe("staff list navigation", () => {
  it.each(["contacts", "partners", "outreach", "tasks"] as const)(
    "preserves the %s page and filters in the action return and adjacent page links",
    (list) => {
      const page = getPageParam(["3", "99"]);
      const q = getSearchTerm(["  Research ? & page=8 #3  ", "ignored"]);
      const values: Record<string, string> =
        list === "tasks"
          ? { view: "overdue", priority: "HIGH" }
          : { q, status: "" };
      const { pathname, filters, redirectTo } = staffListNavigation(
        list,
        page,
        { ...values },
      );
      const form = new FormData();
      form.set("redirectTo", redirectTo);
      const target = getSafeStaffRedirect(form, "/dashboard/staff");
      const actual = new URL(target, "https://example.org");
      expect(actual.pathname).toBe("/dashboard/staff/" + list);
      expect(actual.searchParams.getAll("page")).toEqual(["3"]);
      const expected =
        list === "tasks"
          ? { view: "overdue", priority: "HIGH" }
          : { q: "Research ? & page=8 #3" };
      expect(Object.fromEntries(actual.searchParams)).toEqual({
        ...expected,
        page: "3",
      });
      expect(actual.hash).toBe("");
      const html = renderToStaticMarkup(
        <PaginationControls
          page={page}
          totalPages={4}
          totalCount={67}
          pathname={pathname}
          searchParams={filters}
        />,
      );
      expect(
        links(html).map((url) => Object.fromEntries(url.searchParams)),
      ).toEqual([
        { ...expected, page: "2" },
        { ...expected, page: "4" },
      ]);
    },
  );

  it("omits blank filters and first-page parameters", () => {
    expect(
      staffListNavigation("contacts", 1, { q: "", organizationId: "" })
        .redirectTo,
    ).toBe("/dashboard/staff/contacts");
  });

  it("bounds the active placement selector and clamps stale links independently of the task list", () => {
    const choices = placementChoices(["2", "4"], 222);
    expect(choices.range).toEqual({ skip: 100, take: 100 });
    expect(placementChoices("99", 222).range).toEqual({ skip: 200, take: 100 });
    const { pathname, filters } = staffListNavigation("outreach", 4, {
      q: "a & b",
      placementPage: choices.param,
    });
    const html = renderToStaticMarkup(
      <PlacementChoiceNavigation
        choices={choices}
        pathname={pathname}
        page={4}
        filters={filters}
      />,
    );
    const urls = links(html);
    expect(urls.map((url) => Object.fromEntries(url.searchParams))).toEqual([
      { q: "a & b", page: "4" },
      { q: "a & b", page: "4", placementPage: "3" },
    ]);
    expect(urls.every((url) => url.hash === "#placement-choices")).toBe(true);
    expect(filters.placementPage).toBe("2");
    for (const total of [0, 100]) {
      const first = placementChoices("10", total);
      expect(first.param).toBe("");
      expect(
        renderToStaticMarkup(
          <PlacementChoiceNavigation
            choices={first}
            pathname={pathname}
            page={4}
            filters={filters}
          />,
        ),
      ).toBe("");
    }
  });

  it.each([false, true])(
    "retains the current task link exactly once, present in active selector %s",
    (present) => {
      const task: StaffOutreachTaskItem = {
        id: "task",
        assignedToId: null,
        assignedTo: null,
        completedAt: null,
        contactId: null,
        contact: null,
        description: null,
        dueAt: null,
        notes: null,
        partnerOrganizationId: null,
        partnerOrganization: null,
        placementRequestId: "existing",
        placementRequest: { title: "Linked request" },
        priority: "NORMAL",
        status: "NOT_STARTED",
        title: "",
      };
      const { redirectTo } = staffListNavigation("outreach", 3, {
        q: "A&B",
        placementPage: "2",
      });
      const html = renderToStaticMarkup(
        <StaffOutreachTaskList
          contacts={[]}
          staffUsers={[]}
          organizations={[]}
          tasks={[task]}
          redirectTo={redirectTo}
          placementRequests={
            present
              ? [
                  {
                    id: "existing",
                    title: "Linked request",
                    studentProfile: {
                      user: { firstName: null, lastName: null, email: "" },
                    },
                  },
                ]
              : []
          }
        />,
      );
      expect(html.match(/<option value="existing"/g)).toHaveLength(1);
      expect(html).toContain('<option value="existing" selected="">');
      expect(html.includes("(currently linked)")).toBe(!present);
      expect(html).toContain(
        'value="/dashboard/staff/outreach?q=A%26B&amp;placementPage=2&amp;page=3"',
      );
    },
  );
});
