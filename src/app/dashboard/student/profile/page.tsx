import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { StudentOnboardingForm } from "@/components/student/student-onboarding-form";
import { StudentResumeManager } from "@/components/student/student-resume-manager";
import { prisma } from "@/lib/db/prisma";
import {
  initialStudentOnboardingActionState,
  type StudentOnboardingActionState,
} from "@/lib/student/onboarding-state";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { assertStudentAccess } from "@/lib/student/authorization";
import { buildResumePresentation } from "@/lib/student/resume-presentation";
import { getResumeAlignmentOpportunities } from "@/lib/student/resume-review-data";

export const runtime = "nodejs";

function listToText(value: string[]) {
  return value.join(", ");
}

const gradeYearOptions = new Set([
  "High school freshman",
  "High school sophomore",
  "High school junior",
  "High school senior",
  "College freshman",
  "College sophomore",
  "College junior",
  "College senior",
  "Graduate student",
  "Medical student",
  "Gap year / post-baccalaureate",
  "Other",
]);

function getGradeYearValues(value: string | null | undefined) {
  if (!value || gradeYearOptions.has(value)) {
    return {
      gradeYear: value ?? "",
      gradeYearCustom: "",
    };
  }

  return {
    gradeYear: "Other",
    gradeYearCustom: value,
  };
}

export default async function StudentProfilePage() {
  const { userId } = await assertStudentAccess();
  const user = await getCurrentStudentProfile(userId);
  const profile = user.studentProfile;
  const gradeYearValues = getGradeYearValues(profile?.gradeYear);
  const [resume, alignmentOpportunities] = profile
    ? await Promise.all([
        prisma.resume.findFirst({
          where: {
            studentProfileId: profile.id,
          },
          orderBy: {
            updatedAt: "desc",
          },
        }),
        getResumeAlignmentOpportunities(profile.id),
      ])
    : [null, []];
  const resumePresentation = resume
    ? buildResumePresentation({
        alignmentOpportunities,
        analyzedAt: resume.analyzedAt,
        parsedText: resume.parsedText,
        parseStatus: resume.parseStatus,
        uploadedAt: resume.uploadedAt,
      })
    : null;
  const initialState: StudentOnboardingActionState = {
    ...initialStudentOnboardingActionState,
    values: {
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      school: profile?.school ?? "",
      gradeYear: gradeYearValues.gradeYear,
      gradeYearCustom: gradeYearValues.gradeYearCustom,
      city: profile?.city ?? "",
      state: profile?.state ?? "",
      country: profile?.country ?? "",
      locationPreference: profile?.locationPreference ?? "",
      remotePreference: profile?.remotePreference ?? "",
      interestedSpecialties: listToText(profile?.interestedSpecialties ?? []),
      opportunityTypes: profile?.opportunityTypes ?? [],
      availability: listToText(profile?.availability ?? []),
      languages: listToText(profile?.languages ?? []),
      careerGoals: profile?.careerGoals ?? "",
      linkedinUrl: profile?.linkedinUrl ?? "",
      githubUrl: profile?.githubUrl ?? "",
      portfolioUrl: profile?.portfolioUrl ?? "",
      ageYears: profile?.ageYears?.toString() ?? "",
      maximumTravelMiles: profile?.maximumTravelMiles?.toString() ?? "",
      feePreference: profile?.feePreference ?? "",
      paidOnlyPreference:
        profile?.paidOnlyPreference == null
          ? ""
          : String(profile.paidOnlyPreference),
      preferredSeasons: listToText(profile?.preferredSeasons ?? []),
      certifications: listToText(profile?.certifications ?? []),
      transportationNotes: profile?.transportationNotes ?? "",
    },
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        title="Profile and Resume"
        description="Your interests, schedule and resume help us suggest opportunities."
      >
        <a className="workspace-link" href="#resume">
          Jump to resume
        </a>
      </DashboardHeading>

      <StudentOnboardingForm initialState={initialState} />
      <StudentResumeManager
        hasProfile={Boolean(profile)}
        resume={
          resume
            ? {
                alignments: resumePresentation?.alignments ?? [],
                extractedSections:
                  resumePresentation?.extractedSections ?? null,
                id: resume.id,
                fileName: resume.fileName,
                parseFailureReason: resume.parseFailureReason,
                parseStatus: resume.parseStatus,
                review: resumePresentation?.review ?? null,
                uploadedAt: resume.uploadedAt,
                updatedAt: resume.updatedAt,
              }
            : null
        }
      />
    </div>
  );
}
