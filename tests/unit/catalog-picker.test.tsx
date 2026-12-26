import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CatalogPicker } from "@/components/dashboard/catalog-picker";
import type { ChoicePage } from "@/lib/dashboard/catalog-choices";
import { dashboardSearch, literalContains } from "@/lib/dashboard/search";

const denied = vi.hoisted(() => ({
  admin: vi.fn(async () => {
    throw Error("admin denied");
  }),
  partner: vi.fn(async () => {
    throw Error("partner denied");
  }),
  query: vi.fn(async () => {
    throw Error("unexpected read");
  }),
}));
vi.mock("@/lib/admin/authorization", () => ({
  assertAdminAccess: denied.admin,
}));
vi.mock("@/lib/partner/authorization", () => ({
  assertPartnerAccess: denied.partner,
}));
vi.mock("@/lib/dashboard/catalog-choices", () => ({
  getOrganizationChoices: denied.query,
  getOpportunityChoices: denied.query,
  getPartnerOrganizationChoices: denied.query,
}));
import {
  searchOrganizations,
  searchVerifiedOrganizations,
  searchAdminOpportunities,
  searchPartnerOpportunities,
  searchPartnerOrganizations,
} from "@/app/dashboard/choice-actions";

const initial: ChoicePage = {
  page: 1,
  query: "",
  hasNext: true,
  selected: { id: "chosen", label: "My <clinic> & center" },
  items: [{ id: "first", label: "An option" }],
};
function render(props: ChoicePage) {
  return renderToStaticMarkup(
    <CatalogPicker
      initial={props}
      searchAction={denied.query}
      label="Organization"
      name="organizationId"
      emptyLabel="Choose"
      required
      id="organization"
      error="Check the organization"
    />,
  );
}

describe("authorized catalog choices", () => {
  beforeEach(() => vi.clearAllMocks());
  it("retains a selected ID outside the current alphabetic page without executing a query", () => {
    const html = render(initial);
    expect(html).toContain('name="organizationId"');
    expect(html).toContain('aria-describedby="organization-error"');
    expect(html).toContain('value="chosen" selected=""');
    expect(html).toContain("My &lt;clinic&gt; &amp; center");
    expect(html).toContain("Search all");
    expect(html).toContain('type="search"');
    expect(html).not.toContain('type="submit"');
    expect(denied.query).not.toHaveBeenCalled();
  });
  it("keeps small lists native, with one copy of the selected value", () => {
    const html = render({
      ...initial,
      hasNext: false,
      selected: initial.items[0],
    });
    expect(html).not.toContain('type="search"');
    expect(html.match(/value="first"/g)).toHaveLength(1);
  });
  it("bounds and escapes literal substring filters", () => {
    expect(dashboardSearch(["  test\0  ", "ignored"])).toBe("test");
    expect(dashboardSearch("a".repeat(400))).toHaveLength(120);
    expect(literalContains("50%_\\")).toBe("50\\%\\_\\\\");
  });
  it("rechecks the admin role for each page even with an existing cursor", async () => {
    await expect(
      searchAdminOpportunities("", 2, { id: "prior", direction: "next" }),
    ).rejects.toThrow("admin denied");
    await expect(
      searchAdminOpportunities("", 3, { id: "current", direction: "previous" }),
    ).rejects.toThrow("admin denied");
    expect(denied.admin).toHaveBeenCalledTimes(2);
    expect(denied.query).not.toHaveBeenCalled();
  });
  it("fails closed before any read when the required role is unavailable", async () => {
    for (const action of [
      searchOrganizations,
      searchVerifiedOrganizations,
      searchAdminOpportunities,
    ]) {
      await expect(action("term", 1)).rejects.toThrow("admin denied");
    }
    await expect(searchPartnerOpportunities("term", 1)).rejects.toThrow(
      "partner denied",
    );
    await expect(searchPartnerOrganizations("term", 1)).rejects.toThrow(
      "partner denied",
    );
    expect(denied.admin).toHaveBeenCalledTimes(3);
    expect(denied.partner).toHaveBeenCalledTimes(2);
    expect(denied.query).not.toHaveBeenCalled();
  });
});
