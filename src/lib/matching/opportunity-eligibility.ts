import { programHasEnded } from "@/lib/opportunities/program-end";
import {
  formatGradeLevelCode,
  parseGradeLevelCode,
} from "@/lib/matching/grade-levels";

export type EligibilityCategory =
  "STRONG_MATCH" | "POSSIBLE_MATCH" | "NOT_ELIGIBLE";

export type EligibilityResult = {
  category: EligibilityCategory;
  // Remains in the possible-match filter, but never treat a preference as
  // evidence that the host's age, grade or other requirements are met.
  insufficientInformation?: boolean;
  confirmedMatches: string[];
  concerns: string[];
  unknowns: string[];
  blockingReasons: string[];
};

export type EligibilityStudent = {
  ageYears?: number | null;
  gradeYear?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  certifications?: string[];
  interestedSpecialties?: string[];
  opportunityTypes?: string[];
} | null;

export type EligibilityOpportunity = {
  availabilityStatus?: string | null;
  deadline?: Date | null;
  endsAt?: Date | null;
  visibility?: string | null;
  minimumGpa?: number | null;
  residencyRequirement?: string | null;
  citizenshipRequirement?: string | null;
  requiredExperience?: string | null;
  parentPermissionRequired?: boolean | null;
  workAuthorizationRequired?: boolean | null;
  eligibilityUnknowns?: string[];
  minimumAge?: number | null;
  maximumAge?: number | null;
  acceptedGradeLevels?: string[];
  city?: string | null;
  state?: string | null;
  country?: string | null;
  geographicScope?: string | null;
  requiredCertifications?: string[];
  scheduleRequirements?: string | null;
  specialty?: string | null;
  type?: string | null;
};

export function normalizeEligibility(value: string | null | undefined) {
  return (
    value
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "") ?? ""
  );
}
function overlaps(
  values: string[] | undefined,
  target: string | null | undefined,
) {
  const normalizedTarget = normalizeEligibility(target);
  return Boolean(
    normalizedTarget &&
    values?.some((value) => {
      const normalizedValue = normalizeEligibility(value);
      return (
        normalizedValue === normalizedTarget ||
        normalizedValue.includes(normalizedTarget) ||
        normalizedTarget.includes(normalizedValue)
      );
    }),
  );
}

export const nationwideScopes = [
  "united states nationwide",
  "nationwide",
  "national",
  "usa",
  "united states",
];

export function isUsLocation(country: string | null | undefined) {
  return ["unitedstates", "unitedstatesofamerica", "us", "usa"].includes(
    normalizeEligibility(country),
  );
}

export function evaluateOpportunityEligibility({
  now = new Date(),
  opportunity,
  student,
}: {
  now?: Date;
  opportunity: EligibilityOpportunity;
  student: EligibilityStudent;
}): EligibilityResult {
  const confirmedMatches: string[] = [];
  const concerns: string[] = [];
  const unknowns: string[] = [];
  const blockingReasons: string[] = [];

  if (
    ["CLOSED", "EXPIRED", "ARCHIVED"].includes(
      opportunity.availabilityStatus ?? "",
    )
  ) {
    blockingReasons.push("This listing is not currently available.");
  } else if (
    opportunity.deadline &&
    opportunity.deadline.getTime() < now.getTime()
  ) {
    blockingReasons.push("The deadline has passed.");
  } else if (
    opportunity.visibility !== "STUDENT_PRIVATE" &&
    programHasEnded(opportunity.endsAt, now)
  ) {
    blockingReasons.push("This program has ended.");
  }

  if (opportunity.minimumAge == null && opportunity.maximumAge == null) {
    unknowns.push("The listing does not publish an age requirement.");
  } else if (student?.ageYears == null) {
    concerns.push(
      "Add your age in years to check the published age requirement.",
    );
  } else {
    if (
      opportunity.minimumAge != null &&
      student.ageYears < opportunity.minimumAge
    ) {
      blockingReasons.push(
        `The minimum age is ${opportunity.minimumAge}; your profile indicates ${student.ageYears}.`,
      );
    }
    if (
      opportunity.maximumAge != null &&
      student.ageYears > opportunity.maximumAge
    ) {
      blockingReasons.push(
        `The maximum age is ${opportunity.maximumAge}; your profile indicates ${student.ageYears}.`,
      );
    }
    if (
      (opportunity.minimumAge == null ||
        student.ageYears >= opportunity.minimumAge) &&
      (opportunity.maximumAge == null ||
        student.ageYears <= opportunity.maximumAge)
    ) {
      confirmedMatches.push("Meets the published age range.");
    }
  }

  const grades = opportunity.acceptedGradeLevels ?? [];
  if (grades.length === 0) {
    unknowns.push("The listing does not publish accepted grade levels.");
  } else if (!student?.gradeYear) {
    concerns.push("Add your grade level to check this requirement.");
  } else if (!parseGradeLevelCode(student.gradeYear)) {
    unknowns.push(
      "Your grade level could not be matched to a standard grade code.",
    );
  } else if (
    grades.some(
      (grade) =>
        parseGradeLevelCode(grade) === parseGradeLevelCode(student.gradeYear),
    )
  ) {
    confirmedMatches.push("Accepts your current grade level.");
  } else {
    blockingReasons.push(
      `Your grade level (${student.gradeYear}) is not in the published accepted grade levels (${grades
        .map((grade) => {
          const code = parseGradeLevelCode(grade);
          return code ? formatGradeLevelCode(code) : grade;
        })
        .join(", ")}).`,
    );
  }

  if (opportunity.minimumGpa != null)
    unknowns.push("Check the minimum GPA requirement.");
  if (
    opportunity.residencyRequirement ||
    opportunity.citizenshipRequirement ||
    opportunity.workAuthorizationRequired
  )
    unknowns.push("Confirm the host’s residency or authorization rules.");
  if (opportunity.requiredExperience)
    unknowns.push("Check the experience requirement.");
  if (opportunity.parentPermissionRequired)
    unknowns.push("Review the parent permission requirement.");
  if (opportunity.eligibilityUnknowns?.length)
    unknowns.push("Some eligibility details still need confirmation.");
  if (
    nationwideScopes.includes(
      opportunity.geographicScope?.trim().toLowerCase() ?? "",
    )
  ) {
    if (!isUsLocation(student?.country))
      unknowns.push("Check whether you meet the US location requirement.");
  } else if (opportunity.geographicScope) {
    const requiredLocation = [
      opportunity.city,
      opportunity.state,
      opportunity.country,
    ]
      .filter(Boolean)
      .join(", ");
    const studentLocation = [student?.city, student?.state, student?.country]
      .filter(Boolean)
      .join(", ");
    if (!studentLocation) {
      concerns.push("Add your location to check the geographic restriction.");
    } else if (
      requiredLocation &&
      !overlaps([studentLocation], requiredLocation)
    ) {
      blockingReasons.push(`The listing is restricted to ${requiredLocation}.`);
    } else if (requiredLocation) {
      confirmedMatches.push(
        "Your profile matches the published geographic scope.",
      );
    } else {
      unknowns.push(
        "The geographic restriction is not specific enough to confirm.",
      );
    }
  }

  const requiredCertifications = opportunity.requiredCertifications ?? [];
  if (requiredCertifications.length > 0) {
    if (!student?.certifications?.length) {
      concerns.push(
        "Add certifications to check the published certification requirements.",
      );
    } else {
      const missing = requiredCertifications.filter(
        (required) => !overlaps(student.certifications, required),
      );
      if (missing.length > 0) {
        blockingReasons.push(
          `Missing required certification: ${missing.join(", ")}.`,
        );
      } else {
        confirmedMatches.push(
          "Meets the published certification requirements.",
        );
      }
    }
  }

  if (opportunity.scheduleRequirements) {
    unknowns.push(
      "Review the published schedule requirements before applying.",
    );
  }

  const insufficientInformation =
    confirmedMatches.length === 0 && blockingReasons.length === 0;
  if (
    student &&
    overlaps(student.interestedSpecialties, opportunity.specialty)
  ) {
    confirmedMatches.push(`Matches your interest in ${opportunity.specialty}.`);
  }
  if (student && overlaps(student.opportunityTypes, opportunity.type)) {
    confirmedMatches.push("Matches one of your preferred opportunity types.");
  }

  return {
    blockingReasons,
    insufficientInformation,
    category:
      blockingReasons.length > 0
        ? "NOT_ELIGIBLE"
        : confirmedMatches.length >= 2 &&
            concerns.length === 0 &&
            unknowns.length === 0
          ? "STRONG_MATCH"
          : "POSSIBLE_MATCH",
    confirmedMatches,
    concerns,
    unknowns,
  };
}
