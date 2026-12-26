import "server-only";

import type { OpportunityType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { getOpportunityMatchScore } from "@/lib/matching/match-score";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import {
  cosineSimilarity,
  parseEmbedding,
  similarityToBoost,
} from "@/lib/matching/vector-similarity";
import {
  day,
  explicitlyRemote,
  localLabels,
  paidLabels,
  remoteLabels,
  simple,
  recommendationCandidateLimit,
  recommendationCandidateSql,
} from "@/lib/matching/recommendation-candidates";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

export const recommendationSections = {
  all: "Recommended for you",
  closing: "Closing soon",
  new: "Newly added",
  paid: "Paid opportunities",
  free: "Free programs",
  near: "Near you",
  remote: "Remote opportunities",
  saved: "Based on your saves",
  opening: "Opening soon",
} as const;
export type Section = keyof typeof recommendationSections;
type Options = {
  quick?: { grade: string | null; topic: OpportunityType | null };
  now?: Date;
  section?: Section;
  since?: Date;
};

const signals = { select: { type: true, specialty: true } } as const;

const topicWords = (value?: string | null) =>
  simple(value)
    .split(/[^a-z]+/)
    .filter(
      (w) =>
        w.length > 4 &&
        ![
          "would",
          "about",
          "career",
          "learn",
          "health",
          "interested",
          "experience",
          "opportunity",
          "student",
          "healthcare",
        ].includes(w),
    );

async function getProfile(
  studentProfileId: string | null,
  quick: Options["quick"],
) {
  const profile = studentProfileId
    ? await prisma.studentProfile.findUnique({
        where: {
          id: studentProfileId,
        },
        select: {
          applications: {
            take: 48,
            orderBy: [{ lastActivityAt: "desc" }, { id: "asc" }],
            select: {
              opportunity: signals,
            },
          },
          savedOpportunities: {
            where: { dismissedAt: null },
            take: 48,
            orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
            select: {
              dismissedAt: true,
              opportunity: signals,
            },
          },
          maximumTravelMiles: true,
          paidOnlyPreference: true,
          feePreference: true,
          preferredSeasons: true,
          graduationYear: true,
          major: true,
          careerGoals: true,
          experienceLevel: true,
          user: {
            select: {
              recommendationEvents: {
                where: { eventType: { in: ["CLICK", "IMPRESSION"] } },
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
                take: 75,
                select: { opportunityId: true, eventType: true },
              },
            },
          },
          availability: true,
          city: true,
          country: true,
          interestedSpecialties: true,
          locationPreference: true,
          opportunityTypes: true,
          remotePreference: true,
          state: true,
          ageYears: true,
          gradeYear: true,
          certifications: true,
          resumes: {
            orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
            select: {
              extractedSkills: true,
              id: true,
            },
            take: 1,
          },
        },
      })
    : {
        gradeYear: quick?.grade ?? null,
        opportunityTypes: quick?.topic ? [quick.topic] : [],
        maximumTravelMiles: null,
        paidOnlyPreference: null,
        feePreference: null,
        preferredSeasons: [],
        graduationYear: null,
        major: null,
        careerGoals: null,
        experienceLevel: null,
        user: null,
        applications: [],
        savedOpportunities: [],
        availability: [],
        city: null,
        country: null,
        interestedSpecialties: [],
        locationPreference: null,
        remotePreference: null,
        state: null,
        ageYears: null,
        certifications: [],
        resumes: [],
      };

  return profile;
}

async function getSimilarities(
  studentProfileId: string | null,
  resumeId: string | undefined,
  ids: string[],
) {
  const result = new Map<string, number>();
  if (!studentProfileId || !ids.length) return result;
  const vectors = await prisma.embeddingRecord.findMany({
    where: {
      OR: [
        { entityType: "STUDENT_PROFILE", entityId: studentProfileId },
        ...(resumeId
          ? [{ entityType: "RESUME" as const, entityId: resumeId }]
          : []),
      ],
    },
    take: 2,
    select: { entityType: true, embedding: true },
  });
  const resume = parseEmbedding(
    vectors.find((row) => row.entityType === "RESUME")?.embedding,
  );
  const vector = resume.length
    ? resume
    : parseEmbedding(
        vectors.find((row) => row.entityType === "STUDENT_PROFILE")?.embedding,
      );
  if (!vector.length) return result;
  const opportunities = await prisma.embeddingRecord.findMany({
    where: { entityType: "OPPORTUNITY", entityId: { in: ids } },
    take: recommendationCandidateLimit,
    select: { entityId: true, embedding: true },
  });
  for (const row of opportunities)
    result.set(
      row.entityId,
      cosineSimilarity(vector, parseEmbedding(row.embedding)),
    );
  return result;
}

export async function getRecommendedOpportunities(
  studentProfileId: string | null,
  { quick, now = new Date(), section = "all", since }: Options = {},
) {
  if (studentProfileId !== null && !studentProfileId.trim()) return [];
  const profile = await getProfile(studentProfileId, quick);
  if (!profile) return [];
  const selection = recommendationCandidateSql({
    studentProfileId,
    profile,
    section,
    now,
    since,
  });
  if (!selection) return [];
  const ids = (await prisma.$queryRaw<Array<{ id: string }>>(selection)).map(
    (row) => row.id,
  );
  if (!ids.length) return [];
  const [opportunities, similarities] = await Promise.all([
    prisma.opportunity.findMany({
      where: {
        ...studentDirectoryOpportunityWhere(now),
        id: { in: ids },
        ...(studentProfileId
          ? {
              savedByStudents: { none: { studentProfileId } },
              applications: { none: { studentProfileId } },
            }
          : {}),
      },
      take: recommendationCandidateLimit,
      select: {
        paidStatus: true,
        lastVerifiedAt: true,
        minimumGpa: true,
        requiredExperience: true,
        residencyRequirement: true,
        citizenshipRequirement: true,
        eligibilityUnknowns: true,
        parentPermissionRequired: true,
        workAuthorizationRequired: true,
        deadline: true,
        description: true,
        eligibilityRequirements: true,
        id: true,
        location: true,
        opensAt: true,
        publishedAt: true,
        remoteType: true,
        specialty: true,
        title: true,
        type: true,
        availabilityStatus: true,
        minimumAge: true,
        maximumAge: true,
        acceptedGradeLevels: true,
        requiredCertifications: true,
        city: true,
        state: true,
        country: true,
        geographicScope: true,
        scheduleRequirements: true,
        relationshipType: true,
        organization: {
          select: {
            name: true,
          },
        },
      },
    }),
    getSimilarities(studentProfileId, profile.resumes[0]?.id, ids),
  ]);

  const events = profile.user?.recommendationEvents ?? [];
  const clicked = new Set(
    events.filter((e) => e.eventType === "CLICK").map((e) => e.opportunityId),
  );
  const seen = new Set(events.map((e) => e.opportunityId));
  const saved = profile.savedOpportunities.filter((s) => !s.dismissedAt);
  const interests = topicWords([profile.major, profile.careerGoals].join(" "));
  const ranked = opportunities
    .flatMap((opportunity) => {
      const eligibility = evaluateOpportunityEligibility({
        opportunity,
        student: profile,
        now,
      });
      if (eligibility.category === "NOT_ELIGIBLE") return [];
      if (
        studentProfileId === null &&
        quick?.topic &&
        opportunity.type !== quick.topic
      )
        return [];
      const cost = simple(opportunity.paidStatus);
      const paid = paidLabels.includes(cost);
      const free = cost === "free";
      if (
        (profile.paidOnlyPreference && !paid) ||
        (profile.feePreference === "FREE_ONLY" && !free) ||
        (profile.feePreference === "AVOID_FEES" &&
          /^(fee|fee required|paid by student|tuition)/.test(cost))
      )
        return [];
      const remote = remoteLabels.includes(simple(opportunity.remoteType));
      if (explicitlyRemote(profile.remotePreference) && !remote) return [];
      const near =
        localLabels.includes(simple(opportunity.remoteType)) &&
        Boolean(
          profile.state && simple(opportunity.state) === simple(profile.state),
        );
      const related = (item: {
        opportunity: { type: string; specialty: string | null };
      }) =>
        item.opportunity &&
        (item.opportunity.type === opportunity.type ||
          Boolean(
            opportunity.specialty &&
            simple(item.opportunity.specialty) ===
              simple(opportunity.specialty),
          ));
      const similar = saved.some(related);
      const closing = Boolean(
        opportunity.deadline && +opportunity.deadline <= +now + 14 * day,
      );
      const opening =
        opportunity.availabilityStatus === "OPENING_SOON" &&
        (!opportunity.opensAt || opportunity.opensAt > now);
      if (
        !{
          all: true,
          paid,
          free,
          near,
          saved: similar,
          closing,
          opening,
          new: Boolean(
            opportunity.publishedAt &&
            +opportunity.publishedAt <= +now &&
            +opportunity.publishedAt >= +(since ?? new Date(+now - 7 * day)),
          ),
          remote,
        }[section]
      )
        return [];
      const text = [
        opportunity.title,
        opportunity.description,
        opportunity.scheduleRequirements,
        opportunity.eligibilityRequirements,
        opportunity.specialty,
      ]
        .join(" ")
        .toLowerCase();
      const match = getOpportunityMatchScore({
        opportunity: { ...opportunity, description: text },
        profile,
        resume: profile.resumes.at(0) ?? null,
      });
      const reasons: string[] = [];
      let score = match.score;
      const boost = (points: number, reason: string) => {
        score += points;
        reasons.push(reason);
      };
      if (similar)
        boost(10, "Shares a category or specialty with a saved opportunity.");
      if (near) boost(12, "Located in your state.");
      if (profile.maximumTravelMiles) {
        if (remote) boost(8, "Remote format may reduce travel.");
        else if (
          near &&
          profile.city &&
          simple(opportunity.city) === simple(profile.city)
        )
          boost(8, "In your city. Check the travel distance with the host.");
      }
      if (interests.some((w) => text.includes(w)))
        boost(9, "Mentions a topic from your major or career goals.");
      if (
        profile.graduationYear &&
        text.includes("class of " + profile.graduationYear)
      )
        boost(6, "Mentions your graduation year.");
      if (
        profile.experienceLevel &&
        text.includes(simple(profile.experienceLevel))
      )
        boost(4, "Mentions your experience level.");
      if (profile.preferredSeasons?.some((s) => s && text.includes(simple(s))))
        boost(6, "Mentions a season you prefer.");
      if (profile.applications.some(related))
        boost(5, "Similar to an opportunity in your applications.");
      if (clicked.has(opportunity.id))
        boost(3, "You viewed this opportunity recently.");
      else if (seen.has(opportunity.id)) score -= 5;
      if (paid || free)
        boost(5, paid ? "Offers pay or a stipend." : "Listed as free.");
      if (closing) boost(3, "Applications close within two weeks.");
      if (
        opportunity.lastVerifiedAt &&
        +opportunity.lastVerifiedAt >= +now - 30 * day
      )
        boost(3, "Verified in the last 30 days.");
      if (eligibility.category === "STRONG_MATCH") score += 15;
      const vectorSimilarity = similarities.get(opportunity.id) ?? 0;
      score += similarityToBoost(vectorSimilarity, 8);
      return [
        {
          eligibility,
          vectorSimilarity,
          opportunity: {
            id: opportunity.id,
            title: opportunity.title,
            type: opportunity.type,
            organization: opportunity.organization,
            relationshipType: opportunity.relationshipType,
            availabilityStatus: opportunity.availabilityStatus,
            opensAt: opportunity.opensAt,
            deadline: opportunity.deadline,
            publishedAt: opportunity.publishedAt,
            location: opportunity.location,
            paidStatus: opportunity.paidStatus,
            remoteType: opportunity.remoteType,
          },
          rank: score,
          match: {
            ...match,
            score: Math.max(0, Math.min(100, score)),
            reasons: Array.from(
              new Set([
                ...match.reasons,
                ...reasons,
                ...eligibility.confirmedMatches,
              ]),
            ),
          },
        },
      ];
    })
    .sort(
      (a, b) =>
        b.rank - a.rank ||
        (a.opportunity.deadline?.getTime() ?? Infinity) -
          (b.opportunity.deadline?.getTime() ?? Infinity) ||
        (b.opportunity.publishedAt?.getTime() ?? 0) -
          (a.opportunity.publishedAt?.getTime() ?? 0) ||
        a.opportunity.id.localeCompare(b.opportunity.id),
    );
  const hosts = new Set<string>();
  const first = ranked.filter(({ opportunity }) => {
    const key = simple(opportunity.organization.name);
    if (hosts.has(key)) return false;
    hosts.add(key);
    return true;
  });
  if (first.length >= 6) return first.slice(0, 6);
  return [
    ...first,
    ...ranked
      .filter((item) => !first.includes(item))
      .slice(0, 6 - first.length),
  ];
}
