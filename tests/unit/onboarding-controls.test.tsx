import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { PartnerOnboardingForm } from "@/components/partner/partner-onboarding-form";
import { StudentOnboardingForm } from "@/components/student/student-onboarding-form";
import { initialPartnerOnboardingActionState } from "@/lib/partner/onboarding";
import { siteConfig } from "@/lib/site-config";
import { initialStudentOnboardingActionState } from "@/lib/student/onboarding-state";

// These tests render controls only. Fail if rendering triggers a write.
vi.mock("@/app/dashboard/student/onboarding/actions", () => ({
  saveStudentProfile() {
    throw new Error("Unexpected student submission");
  },
}));
vi.mock("@/app/(auth)/partner-onboarding/actions", () => ({
  createPartnerWorkspace() {
    throw new Error("Unexpected partner submission");
  },
}));

describe("student onboarding controls", () => {
  it.each(["About you", "Location", "Interests", "Goals"])(
    "identifies %s as the current step and only requests age confirmation at the start",
    (title) => {
      const step = ["About you", "Location", "Interests", "Goals"].indexOf(
        title,
      );
      const html = renderToStaticMarkup(
        <StudentOnboardingForm
          initialStep={step}
          initialState={initialStudentOnboardingActionState}
          requiresMinimumAgeAffirmation
        />,
      );
      expect(html.match(/aria-current="step"/g)).toHaveLength(1);
      expect(html).toContain(`Step ${step + 1} of 4. </span>${title}`);
      expect(html).toContain(`name="step" value="${step}"`);
      const ageControl = html.match(
        /<input [^>]*name="minimumAgeAffirmation"[^>]*>/,
      )?.[0];
      expect(ageControl?.includes("required")).toBe(step === 0);
      expect(html.includes("Back</button>")).toBe(step > 0);
      expect(html.includes("Save and finish")).toBe(step === 3);
    },
  );

  it("keeps a saved custom academic stage and normalized specialties on resume", () => {
    const html = renderToStaticMarkup(
      <StudentOnboardingForm
        initialStep={2}
        initialState={{
          ...initialStudentOnboardingActionState,
          values: {
            ...initialStudentOnboardingActionState.values,
            gradeYear: "Other",
            gradeYearCustom: "Dual enrollment",
            interestedSpecialties: "Pediatrics, pediatrics, sports medicine",
          },
        }}
      />,
    );
    expect(html).toContain('name="gradeYearCustom" value="Dual enrollment"');
    expect(html).toContain(
      'name="interestedSpecialties" value="Pediatrics, Sports Medicine"',
    );
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Remove Sports Medicine"');
    expect(html).not.toContain('name="minimumAgeAffirmation"');
  });
});

describe("partner onboarding controls", () => {
  it("binds errors to the correct input and keeps the contact email read-only", () => {
    const html = renderToStaticMarkup(
      <PartnerOnboardingForm
        contactEmail=""
        initialState={{
          ...initialPartnerOnboardingActionState,
          fieldErrors: { name: "Organization name is required." },
          formError: "Review the highlighted fields.",
        }}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-describedby="name-error"');
    expect(html).toContain('id="name-error"');
    expect(html).toContain('for="partner-name"');
    expect(html).not.toContain('name="contactEmail"');
    expect(html.match(/autoComplete="organization-title"/g)).toHaveLength(1);
  });

  it("offers support instead of another submission during pending activation", () => {
    const html = renderToStaticMarkup(
      <PartnerOnboardingForm
        contactEmail=""
        initialState={{
          ...initialPartnerOnboardingActionState,
          status: "activation_pending",
          formError: "Account activation did not finish.",
        }}
      />,
    );
    expect(html).toContain("Account activation did not finish.");
    expect(html).toContain(siteConfig.mailto.support);
    expect(html).not.toContain("<form");
  });
});
