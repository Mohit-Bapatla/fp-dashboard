import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { MatchResume, MatchStudentProfile } from "./match-score";

// Match the deterministic fit score without moving every description through
// Prisma. Treat user-supplied %, _, and backslash as literal characters.
function literalContains(value: string) {
  return "%" + value.replace(/[\\%_]/g, "\\$&") + "%";
}
const normalize = (value: string) => value.toLowerCase().trim();

function overlap(values: string[], column: Prisma.Sql) {
  const terms = [...new Set(values.map(normalize).filter(Boolean))];
  if (!terms.length) return Prisma.sql`FALSE`;
  const target = Prisma.sql`lower(btrim(${column}))`;
  if (terms.length === 1)
    return Prisma.sql`(nullif(${target},'') IS NOT NULL AND
    (strpos(${target},${terms[0]})>0 OR strpos(${terms[0]},${target})>0))`;
  return Prisma.sql`(nullif(${target},'') IS NOT NULL AND (
    ${target} LIKE ANY(${terms.map(literalContains)}::text[]) OR
    EXISTS(SELECT 1 FROM unnest(${terms}::text[]) v(term) WHERE strpos(v.term,${target})>0)))`;
}

function evidence(values: string[]) {
  if (!values.length) return Prisma.sql`0`;
  const terms = [...new Set(values.map(normalize).map(literalContains))];
  return Prisma.sql`CASE WHEN lower(concat_ws(' ',nullif(o.title,''),nullif(o.description,''),
    nullif(o."eligibilityRequirements",''),nullif(o.specialty,'')))
    LIKE ANY(${terms}::text[]) THEN 10 ELSE 0 END`;
}

export function fitSql(profile: MatchStudentProfile, resume: MatchResume) {
  const location = [
    profile.city,
    profile.state,
    profile.country,
    profile.locationPreference,
  ]
    .filter(Boolean)
    .join(" ");
  return Prisma.sql`(
    CASE WHEN ${overlap(profile.interestedSpecialties, Prisma.sql`o.specialty`)} THEN 30 ELSE 0 END
    + CASE WHEN o.type = ANY(${profile.opportunityTypes}::"OpportunityType"[]) THEN 20 ELSE 0 END
    + CASE WHEN ${overlap([location], Prisma.sql`o.location`)} THEN 15 ELSE 0 END
    + CASE WHEN ${overlap([profile.remotePreference ?? ""], Prisma.sql`o."remoteType"`)} THEN 15 ELSE 0 END
    + ${evidence(profile.availability)} + ${evidence(resume?.extractedSkills ?? [])}
  )`;
}

// A record outside the intersection of type and specialty receives at most
// the 30-point specialty award plus all available auxiliary signals. Never
// shortcut on a tie. Optional vector boosts apply only after the exact
// 48-record partition has been established.
export function preferredFitProbe(
  profile: MatchStudentProfile,
  resume: MatchResume,
  completeSpecialties: string[] | null,
) {
  if (
    !profile.opportunityTypes.length ||
    !profile.interestedSpecialties.length ||
    !completeSpecialties?.length
  )
    return null;
  const outside =
    30 +
    ([
      profile.city,
      profile.state,
      profile.country,
      profile.locationPreference,
    ].some(Boolean)
      ? 15
      : 0) +
    (profile.remotePreference ? 15 : 0) +
    (profile.availability.length ? 10 : 0) +
    (resume?.extractedSkills.length ? 10 : 0);
  // Use PostgreSQL's own case conversion and literal overlap for both the
  // index prefix and the full comparison. Keep labels out of the cache key.
  const labels = Prisma.sql`ARRAY(
   SELECT left(lower(label),64) FROM unnest(${completeSpecialties}::text[]) AS labels(label)
   WHERE ${overlap(profile.interestedSpecialties, Prisma.sql`labels.label`)}
 )`;
  const where = Prisma.sql`o.type=ANY(${profile.opportunityTypes}::"OpportunityType"[])
   AND o.specialty IS NOT NULL AND left(lower(btrim(o.specialty)),64)=ANY(${labels})
   AND ${overlap(profile.interestedSpecialties, Prisma.sql`o.specialty`)}`;
  return { outside, where };
}
