import { describe, expect, it } from "vitest";

import {
  activeStatuses,
  getApplicationFilters,
  historyStatuses,
  statusOptions,
} from "@/app/dashboard/student/applications/filters";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { preparatoryApplicationStatuses } from "@/lib/student/application-workspace";

describe("student application tracker", () => {
  it("includes drafts and every resumable workspace in the default view", () => {
    const filters = getApplicationFilters({});
    expect(filters.view).toBe("active");
    expect(filters.statusScope).toContain("DRAFT");
    expect(filters.statusScope).toEqual(
      expect.arrayContaining([...preparatoryApplicationStatuses]),
    );
  });

  it("counts each application status in exactly one view", () => {
    const statuses = Object.values(ApplicationStatus);
    expect([...statusOptions].sort()).toEqual(statuses.sort());
    expect(historyStatuses).toEqual(["REJECTED", "WITHDRAWN"]);
    expect(getApplicationFilters({ view: "history" }).statusScope).toEqual(
      historyStatuses,
    );
    expect(getApplicationFilters({ view: "all" }).statusScope).toBeUndefined();
  });

  it.each([
    ["history", "DRAFT", "active"],
    ["active", "REJECTED", "history"],
    [undefined, "WITHDRAWN", "history"],
    ["all", "ACCEPTED", "all"],
    ["all", "WITHDRAWN", "all"],
  ])("keeps the %s view consistent with %s", (view, status, selected) => {
    expect(getApplicationFilters({ view, status })).toEqual({
      view: selected,
      status,
      statusScope: [status],
    });
  });

  it("ignores unsupported or repeated parameters", () => {
    expect(
      getApplicationFilters({ view: "unknown", status: ["DRAFT", "ACCEPTED"] }),
    ).toEqual({ view: "active", status: "", statusScope: activeStatuses });
    expect(
      getApplicationFilters({ view: "history", status: "INVALID" }),
    ).toEqual({ view: "history", status: "", statusScope: historyStatuses });
  });
});
