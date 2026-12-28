import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { PartnerOpportunityForm } from "@/components/partner/partner-opportunity-form";
import { emptyPartnerOpportunityFormValues } from "@/lib/partner/opportunity-validation";

vi.mock("@/app/dashboard/partner/opportunities/actions", () => ({
  savePartnerOpportunity() {
    throw new Error(
      "Unexpected submission while rendering opportunity controls",
    );
  },
}));

const emptyChoices = {
  items: [],
  selected: null,
  query: "",
  page: 1,
  hasNext: false,
};
describe("partner opportunity controls", () => {
  it.each(["Published", "Pending Approval", "Closed", "Archived"])(
    "renders %s fields as saved details without input examples or submission controls",
    (statusLabel) => {
      const html = renderToStaticMarkup(
        <PartnerOpportunityForm
          canEdit={false}
          initialValues={emptyPartnerOpportunityFormValues}
          organizations={emptyChoices}
          statusLabel={statusLabel}
        />,
      );
      expect(html).toContain(statusLabel);
      expect(html).not.toMatch(/<(?:form|input|textarea|select|button)\b/);
      expect(html).not.toContain("Resume, transcript, parent consent");
      expect(html).toMatch(/Capacity<\/dt><dd[^>]*>Not provided<\/dd>/);
      expect(html).toMatch(
        /Required documents<\/dt><dd[^>]*>Not provided<\/dd>/,
      );
      expect(html).toContain('href="/dashboard/partner/opportunities"');
    },
  );

  it("preserves multiline text and calendar dates without interpreting markup", () => {
    const text = "A".repeat(640);
    const html = renderToStaticMarkup(
      <PartnerOpportunityForm
        canEdit={false}
        initialValues={{
          ...emptyPartnerOpportunityFormValues,
          deadline: "2026-12-19",
          eligibilityRequirements: text + "\n<end>",
          capacity: "0",
        }}
        organizations={emptyChoices}
      />,
    );
    expect(html).toContain(text + "\n&lt;end&gt;");
    expect(html).toContain("Dec 19, 2026");
    expect(html).toMatch(/Capacity<\/dt><dd[^>]*>0<\/dd>/);
  });

  it("exposes exactly the existing action fields on the blank draft", () => {
    const html = renderToStaticMarkup(
      <PartnerOpportunityForm
        canEdit
        initialValues={emptyPartnerOpportunityFormValues}
        organizations={emptyChoices}
        statusLabel="Draft"
      />,
    );
    expect(html).toContain("Save draft");
    expect(html.match(/ required=""/g)).toHaveLength(3);
    const names = [...html.matchAll(/\bname="([^"]+)"/g)].map(
      ([, name]) => name,
    );
    expect(names.sort()).toEqual(
      Object.keys(emptyPartnerOpportunityFormValues).sort(),
    );
  });
});
