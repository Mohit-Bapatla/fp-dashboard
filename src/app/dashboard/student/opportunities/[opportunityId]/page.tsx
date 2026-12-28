import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOpportunityOpening } from "@/components/opportunities/opportunity-presentation";

import {
  StudentOpportunityDetail,
  SimilarOpportunities,
} from "@/components/student/student-opportunity-detail";
import { getOpportunityMatchExplanation } from "@/lib/matching/explanations";
import { getOpportunityMatchScore } from "@/lib/matching/match-score";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { isSafeExternalUrl } from "@/lib/security/safe-url";
import {
  cosineSimilarity,
  getEmbeddingVectorForEntity,
  parseEmbedding,
} from "@/lib/matching/vector-similarity";
import { assertStudentAccess } from "@/lib/student/authorization";
import { canSubmitExistingApplication } from "@/lib/student/application-workspace";
import {
  directoryBackLink,
  directoryReturnParams,
  type DirectorySearchParams,
} from "@/lib/student/opportunity-filters";
import { getCurrentStudentProfile } from "@/lib/student/profile";
import { getCompletedStudentProfile } from "@/lib/student/profile-completion";
import { prisma } from "@/lib/db/prisma";
import {
  isStudentOpportunityPreparable,
  isStudentOpportunitySubmittable,
  studentAccessibleReadOnlyOpportunityWhere,
  studentDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";

type StudentOpportunityDetailPageProps = {
  searchParams: Promise<DirectorySearchParams>;
  params: Promise<{
    opportunityId: string;
  }>;
};

export default async function StudentOpportunityDetailPage({
  params,
  searchParams,
}: StudentOpportunityDetailPageProps) {
  const { userId } = await assertStudentAccess();

  const [{ opportunityId }, query] = await Promise.all([params, searchParams]);
  const user = await getCurrentStudentProfile(userId);
  const profile = getCompletedStudentProfile(user.studentProfile);
  const opportunity = await prisma.opportunity.findFirst({
    where: studentAccessibleReadOnlyOpportunityWhere(
      opportunityId,
      profile?.id ?? null,
    ),
    select: {
      applicationMethod: true,
      id: true,
      title: true,
      description: true,
      shortDescription: true,
      isRolling: true,
      minimumGpa: true,
      residencyRequirement: true,
      citizenshipRequirement: true,
      requiredExperience: true,
      parentPermissionRequired: true,
      workAuthorizationRequired: true,
      transportationNotes: true,
      type: true,
      specialty: true,
      location: true,
      remoteType: true,
      paidStatus: true,
      deadline: true,
      capacity: true,
      eligibilityRequirements: true,
      requiredDocuments: true,
      applicationInstructions: true,
      publishedAt: true,
      createdAt: true,
      relationshipType: true,
      officialSourceUrl: true,
      officialApplicationUrl: true,
      verificationStatus: true,
      lastVerifiedAt: true,
      nextVerificationAt: true,
      availabilityStatus: true,
      opensAt: true,
      startsAt: true,
      endsAt: true,
      city: true,
      state: true,
      country: true,
      geographicScope: true,
      minimumAge: true,
      maximumAge: true,
      acceptedGradeLevels: true,
      requiredCertifications: true,
      eligibilityUnknowns: true,
      estimatedApplicationMinutes: true,
      essayQuestionCount: true,
      scheduleRequirements: true,
      estimatedWeeklyHours: true,
      status: true,
      sourceType: true,
      studentOrganizationName: true,
      studentOwnerProfileId: true,
      visibility: true,
      organization: {
        select: {
          name: true,
          website: true,
          description: true,
        },
      },
    },
  });

  if (!opportunity) {
    notFound();
  }

  const [application, resume, saved] = profile
    ? await Promise.all([
        prisma.application.findUnique({
          where: {
            studentProfileId_opportunityId: {
              studentProfileId: profile.id,
              opportunityId: opportunity.id,
            },
          },
          select: {
            id: true,
            status: true,
            submittedAt: true,
          },
        }),
        prisma.resume.findFirst({
          where: {
            studentProfileId: profile.id,
          },
          orderBy: {
            updatedAt: "desc",
          },
          select: {
            extractedSkills: true,
          },
        }),
        opportunity.visibility === "PUBLIC_DIRECTORY"
          ? prisma.savedOpportunity.findUnique({
              where: {
                studentProfileId_opportunityId: {
                  studentProfileId: profile.id,
                  opportunityId,
                },
                dismissedAt: null,
              },
              select: { followReopening: true },
            })
          : null,
      ])
    : [null, null, null];
  const now = new Date();
  const preparationAllowed = isStudentOpportunityPreparable(
    opportunity,
    profile?.id ?? "",
    now,
  );
  const submissionAllowed = isStudentOpportunitySubmittable(
    opportunity,
    profile?.id ?? "",
    now,
  );
  const opening =
    preparationAllowed && !submissionAllowed
      ? getOpportunityOpening(opportunity, now)
      : null;
  const applyState = !preparationAllowed
    ? ({ kind: "unavailable" } as const)
    : !profile
      ? ({ kind: "needsProfile" } as const)
      : application && canSubmitExistingApplication(application.status)
        ? ({
            kind: "workspace",
            applicationId: application.id,
            submissionAllowed,
          } as const)
        : application
          ? ({
              kind: "alreadyApplied",
              status: application.status,
              submittedAt: application.submittedAt,
            } as const)
          : ({ kind: "canPrepare", submissionAllowed } as const);
  const match = profile
    ? getOpportunityMatchScore({
        opportunity,
        profile,
        resume: resume,
      })
    : null;
  const explanation = match
    ? getOpportunityMatchExplanation({
        match,
        opportunitySkills: opportunity.specialty ? [opportunity.specialty] : [],
        resumeSkills: resume?.extractedSkills ?? [],
      })
    : null;
  const eligibility = evaluateOpportunityEligibility({
    now,
    opportunity,
    student: profile,
  });
  const safeOpportunity = {
    ...opportunity,
    organization: {
      ...opportunity.organization,
      website: isSafeExternalUrl(opportunity.organization.website)
        ? opportunity.organization.website
        : null,
    },
    officialSourceUrl: isSafeExternalUrl(opportunity.officialSourceUrl)
      ? opportunity.officialSourceUrl
      : null,
    officialApplicationUrl: isSafeExternalUrl(
      opportunity.officialApplicationUrl,
    )
      ? opportunity.officialApplicationUrl
      : null,
  };
  return (
    <>
      <StudentOpportunityDetail
        back={directoryBackLink("student", query, opportunityId)}
        returnParams={directoryReturnParams(query, "student")}
        applyState={applyState}
        opening={opening}
        explanation={explanation}
        match={match}
        opportunity={safeOpportunity}
        eligibility={eligibility}
        isSaved={Boolean(saved)}
        followReopening={saved?.followReopening ?? false}
        submissionAllowed={submissionAllowed}
        canPrepare={preparationAllowed}
        hasProfile={Boolean(profile)}
      />
      {opportunity.visibility === "PUBLIC_DIRECTORY" ? (
        <Suspense fallback={null}>
          <SimilarMatches id={opportunity.id} />
        </Suspense>
      ) : null}
    </>
  );
}

// Filter candidates before loading vectors, and never run a separate database
// lookup for each positive similarity. This section can stream after the listing.
async function SimilarMatches({ id }: { id: string }) {
  const vector = await getEmbeddingVectorForEntity({
    entityId: id,
    entityType: "OPPORTUNITY",
  });
  if (!vector.length) return null;
  const listings = await prisma.opportunity.findMany({
    where: { ...studentDirectoryOpportunityWhere(), id: { not: id } },
    select: {
      id: true,
      organization: { select: { name: true } },
      specialty: true,
      title: true,
      type: true,
    },
  });
  if (!listings.length) return null;
  const records = await prisma.embeddingRecord.findMany({
    where: {
      entityType: "OPPORTUNITY",
      entityId: { in: listings.map((item) => item.id) },
    },
    select: { embedding: true, entityId: true },
  });
  const scores = new Map(
    records.map((record) => [
      record.entityId,
      cosineSimilarity(vector, parseEmbedding(record.embedding)),
    ]),
  );
  const matches = listings
    .map((listing) => ({ ...listing, similarity: scores.get(listing.id) ?? 0 }))
    .filter((item) => item.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);
  return matches.length ? <SimilarOpportunities listings={matches} /> : null;
}
