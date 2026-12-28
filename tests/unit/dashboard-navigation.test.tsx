import {
  serviceHourFilters,
  summarizeServiceHours,
} from "@/app/dashboard/admin/service-hours/filters";
import { buildPageHref, getPagination, getTotalPages } from "@/lib/pagination";
import { listingErrorPath } from "@/app/dashboard/listing-feedback";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  activeDashboardItem,
  dashboardRoleForPath,
  roleNavigation,
  type DashboardRole,
} from "@/components/dashboard/role-config";
import { countRows, StatusBreakdown } from "@/components/dashboard/overview";
import { DashboardNotificationLink } from "@/components/dashboard/dashboard-notification-link";
import { RecordTable } from "@/components/dashboard/record-table";
import { StudentWelcome, PartnerWelcome } from "@/components/dashboard/welcome";
import {
  appRoles,
  canAccessDashboardPath,
  getDashboardPathForRole,
} from "@/lib/auth/roles";

describe("dashboard navigation", () => {
  it.each([
    [undefined, "", "Notifications"],
    [0, "", "Notifications"],
    [1, "1", "1 unread notification"],
    [2, "2", "2 unread notifications"],
    [99, "99", "99 unread notifications"],
    [1234, "99+", "99+ notifications · 1,234 unread"],
  ] as const)(
    "keeps the visible notification badge in the spoken name for %s unread",
    (unreadCount, badge, name) => {
      const link = renderToStaticMarkup(
        <DashboardNotificationLink unreadCount={unreadCount} />,
      );
      expect(link).toContain('href="/dashboard/notifications"');
      expect(link).toContain(`aria-label="${name}"`);
      if (badge) {
        expect(link).toContain(`<span>${badge}</span>`);
        expect(name).toContain(badge);
      } else {
        expect(link).not.toContain("<span>");
      }
    },
  );

  it.each(appRoles)("lists only existing destinations for %s", (role) => {
    const home = getDashboardPathForRole(role);
    const navigation = roleNavigation[dashboardRoleForPath(role, home)];
    const links = navigation.map((item) => item.href);
    expect(links[0]).toBe(home);
    expect(new Set(links).size).toBe(links.length);
    expect(links).toContain("/dashboard/notifications");
    expect(links).toContain("/dashboard/support");
    for (const href of links) {
      expect(canAccessDashboardPath(role, href)).toBe(true);
      expect(
        existsSync(join(process.cwd(), "src/app", href, "page.tsx")),
        href,
      ).toBe(true);
    }
  });

  it("keeps privileged navigation tied to the session role", () => {
    expect(dashboardRoleForPath("ADMIN", "/dashboard/staff/tasks")).toBe(
      "staff",
    );
    expect(dashboardRoleForPath("SUPER_ADMIN", "/dashboard/staff")).toBe(
      "staff",
    );
    expect(dashboardRoleForPath("ADMIN", "/dashboard/notifications")).toBe(
      "admin",
    );
    expect(dashboardRoleForPath("STUDENT", "/dashboard/admin")).toBe("student");
    expect(dashboardRoleForPath("PARTNER", "/dashboard/staff")).toBe("partner");
  });

  it.each([
    [
      "admin",
      "/dashboard/admin/opportunities/verification",
      "/dashboard/admin/opportunities/verification",
    ],
    [
      "admin",
      "/dashboard/admin/opportunities/record/edit",
      "/dashboard/admin/opportunities",
    ],
    [
      "student",
      "/dashboard/student/opportunities/record/apply",
      "/dashboard/student/opportunities",
    ],
    ["student", "/dashboard/student/onboarding", "/dashboard/student/profile"],
    [
      "partner",
      "/dashboard/partner/opportunities/new",
      "/dashboard/partner/opportunities",
    ],
    [
      "staff",
      "/dashboard/staff/outreach/assistant",
      "/dashboard/staff/outreach/assistant",
    ],
    ["staff", "/dashboard/support", "/dashboard/support"],
  ] as const)(
    "selects the closest matching %s section for %s",
    (role, path, expected) => {
      expect(activeDashboardItem(role as DashboardRole, path)?.href).toBe(
        expected,
      );
    },
  );

  it("keeps setup and help available when no private data exists", () => {
    const welcome = renderToStaticMarkup(
      createElement(StudentWelcome, { hasProfile: false }),
    );
    expect(welcome).toContain('href="/dashboard/student/onboarding"');
    expect(welcome).toContain('href="/dashboard/student/opportunities"');
    const unlinked = renderToStaticMarkup(createElement(PartnerWelcome));
    expect(unlinked).toContain("Organization not connected");
    expect(unlinked).toContain('href="/dashboard/support"');
  });
});

describe("dashboard summaries", () => {
  it("retains the listing query and page when reporting a failed status change", () => {
    const path = listingErrorPath(
      "/dashboard/admin/opportunities?status=DRAFT&page=3",
      "Verify the organization & listing",
    );
    const url = new URL(path, "https://example.org");
    expect(url.searchParams.get("status")).toBe("DRAFT");
    expect(url.searchParams.get("page")).toBe("3");
    expect(url.searchParams.get("error")).toBe(
      "Verify the organization & listing",
    );
  });
  it("renders open activity using the observed totals and does not invent a breakdown for empty data", () => {
    const items = [
      { status: "UNDER_REVIEW", _count: { _all: 1 } },
      { status: "SUBMITTED", _count: { _all: 3 } },
    ];
    expect(countRows(items, "SUBMITTED")).toBe(3);
    expect(countRows(items, "SUBMITTED", "UNDER_REVIEW")).toBe(4);
    expect(countRows(items, "WITHDRAWN")).toBe(0);
    const summary = renderToStaticMarkup(
      createElement(StatusBreakdown, { items }),
    );
    expect(summary).toContain("Under review");
    expect(summary).toContain("width:25%");
    expect(summary).toContain("width:75%");
    const empty = renderToStaticMarkup(
      createElement(StatusBreakdown, { items: [], empty: "None available" }),
    );
    expect(empty).toContain("None available");
    expect(empty).not.toContain("width:");
  });

  it("associates each record with its row and column headings", () => {
    type Row = { id: string; name: string; count: number };
    const records = renderToStaticMarkup(
      createElement(RecordTable<Row>, {
        label: "Records",
        rows: [{ id: "row", name: "Entry", count: 0 }],
        columns: [
          { label: "Name", render: (row) => row.name },
          { label: "Count", render: (row) => row.count },
        ],
      }),
    );
    expect(records).toContain('role="table"');
    expect(records).toContain('scope="row"');
    expect(records).toContain('scope="col"');
    expect(records).toContain('aria-label="Records"');
    expect(records).toContain(">0<");
  });
});

describe("admin certificate queue", () => {
  it("keeps older requests accessible and limits results to the public partner scope", () => {
    const { where, filters } = serviceHourFilters({
      certificate: "PENDING_APPROVAL",
      verification: "VERIFIED",
    });
    expect(where).toEqual({
      certificateStatus: "PENDING_APPROVAL",
      verificationStatus: "VERIFIED",
      opportunity: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
      partnerOrganization: { isSystemPlaceholder: false },
    });
    const totals = summarizeServiceHours(
      [
        {
          certificateStatus: "PENDING_APPROVAL",
          verificationStatus: "VERIFIED",
          _count: { _all: 101 },
          _sum: { hours: 125.5 },
        },
        {
          certificateStatus: "PENDING_APPROVAL",
          verificationStatus: "PENDING",
          _count: { _all: 1 },
          _sum: { hours: 3 },
        },
        {
          certificateStatus: "APPROVED",
          verificationStatus: "VERIFIED",
          _count: { _all: 2 },
          _sum: { hours: 14 },
        },
      ],
      filters,
    );
    expect(totals).toEqual({
      total: 104,
      pendingCertificates: 102,
      verifiedHours: 139.5,
      matching: 101,
    });
    const page = getTotalPages(totals.matching);
    expect(getPagination(page).skip).toBe(100);
    expect(
      buildPageHref({
        page,
        pathname: "/dashboard/admin/service-hours",
        searchParams: filters,
      }),
    ).toBe(
      "/dashboard/admin/service-hours?certificate=PENDING_APPROVAL&verification=VERIFIED&page=6",
    );
  });
  it("ignores invalid service-hour filters without removing directory restrictions", () => {
    const { where, filters } = serviceHourFilters({
      certificate: "INVALID",
      verification: "INVALID",
    });
    expect(filters).toEqual({});
    expect(where).toEqual({
      opportunity: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
      partnerOrganization: { isSystemPlaceholder: false },
    });
  });
});
