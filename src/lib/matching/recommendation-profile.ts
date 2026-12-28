import "server-only";
import type {
  StudentProfile,
  Opportunity,
  RecommendationEvent,
  Resume,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

type Signal = { opportunity: Pick<Opportunity, "type" | "specialty"> };
type Profile = Pick<
  StudentProfile,
  | "maximumTravelMiles"
  | "paidOnlyPreference"
  | "feePreference"
  | "preferredSeasons"
  | "graduationYear"
  | "major"
  | "careerGoals"
  | "experienceLevel"
  | "availability"
  | "city"
  | "country"
  | "interestedSpecialties"
  | "locationPreference"
  | "opportunityTypes"
  | "remotePreference"
  | "state"
  | "ageYears"
  | "gradeYear"
  | "certifications"
> & {
  applications: Signal[];
  savedOpportunities: (Signal & { dismissedAt: null })[];
  resumes: Pick<Resume, "id" | "extractedSkills">[];
  user: {
    recommendationEvents: Pick<
      RecommendationEvent,
      "opportunityId" | "eventType"
    >[];
  };
};

// One scoped, uncached read per profile. Aggregate each already bounded group
// independently to avoid a product of saves, applications and events. Never
// select contact details, resume text, applications or analytics search terms.
export async function getRecommendationProfile(id: string) {
  const [profile] = await prisma.$queryRaw<Profile[]>`
   SELECT p."maximumTravelMiles",p."paidOnlyPreference",p."feePreference",p."preferredSeasons",
     p."graduationYear",p.major,p."careerGoals",p."experienceLevel",p.availability,p.city,
     p.country,p."interestedSpecialties",p."locationPreference",p."opportunityTypes"::text[] AS "opportunityTypes",
     p."remotePreference",p.state,p."ageYears",p."gradeYear",p.certifications,
     coalesce((SELECT json_agg(a) FROM (
       SELECT json_build_object('type',o.type,'specialty',o.specialty) AS opportunity
       FROM "Application" h JOIN "Opportunity" o ON o.id=h."opportunityId"
       WHERE h."studentProfileId"=p.id ORDER BY h."lastActivityAt" DESC,h.id ASC LIMIT 48
     ) a),'[]'::json) AS applications,
     coalesce((SELECT json_agg(s) FROM (
       SELECT json_build_object('type',o.type,'specialty',o.specialty) AS opportunity,h."dismissedAt"
       FROM "SavedOpportunity" h JOIN "Opportunity" o ON o.id=h."opportunityId"
       WHERE h."studentProfileId"=p.id AND h."dismissedAt" IS NULL
       ORDER BY h."updatedAt" DESC,h.id ASC LIMIT 48
     ) s),'[]'::json) AS "savedOpportunities",
     coalesce((SELECT json_agg(r) FROM (
       SELECT r.id,r."extractedSkills" FROM "Resume" r WHERE r."studentProfileId"=p.id
       ORDER BY r."updatedAt" DESC,r.id ASC LIMIT 1
     ) r),'[]'::json) AS resumes,
     json_build_object('recommendationEvents',coalesce((SELECT json_agg(e) FROM (
       SELECT e."opportunityId",e."eventType" FROM "RecommendationEvent" e
       WHERE e."userId"=p."userId" AND e."eventType" IN ('CLICK','IMPRESSION')
       ORDER BY e."createdAt" DESC,e.id ASC LIMIT 75
     ) e),'[]'::json)) AS "user"
   FROM "StudentProfile" p WHERE p.id=${id} LIMIT 1`;
  return profile ?? null;
}
