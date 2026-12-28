import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { parseGradeLevelCode } from "@/lib/matching/grade-levels";
import {
  type EligibilityCategory,
  type EligibilityStudent,
  isUsLocation,
  nationwideScopes,
  normalizeEligibility,
} from "@/lib/matching/opportunity-eligibility";

// All predicates below apply to alias o AFTER directory visibility, including
// the inclusive deadline, has been required. This module never grants access.
// Keep these in lockstep with evaluateOpportunityEligibility. The disposable
// lab compares every category across combinations of requirements and profiles.
const missingGrade = Prisma.sql`coalesce(cardinality(o."acceptedGradeLevels"), 0) = 0`;
const noCertifications = Prisma.sql`coalesce(cardinality(o."requiredCertifications"), 0) = 0`;

// JS trim also strips tabs, NBSP and other Unicode whitespace. Avoid letting
// the database locale alter [a-z] or convert I to a dotless i.
const whitespace =
  "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";
const nationwide = Prisma.sql`lower(btrim(o."geographicScope", ${whitespace}) COLLATE "C") IN (${Prisma.join(nationwideScopes)})`;

// U+0130 lowercases to i + a combining dot. U+212A lowercases to k.
// Subsequent ASCII-only normalization discards the dot and all diacritics.
function normalized(value: Prisma.Sql) {
  return Prisma.sql`regexp_replace(lower(translate(coalesce(${value}, ''), 'İK', 'ik') COLLATE "C"), '[^a-z0-9]+', '', 'g')`;
}

function locationCheck(student: EligibilityStudent) {
  const location = [student?.city, student?.state, student?.country]
    .filter(Boolean)
    .join(", ");
  if (!location) return Prisma.sql`TRUE`;
  const match = normalizeEligibility(location);
  const required = Prisma.sql`concat_ws('', o.city, o.state, o.country)`;
  const target = normalized(required);
  // Missing location data is inconclusive. It cannot cause a block or a
  // strong match when a local restriction has been published.
  return Prisma.sql`(CASE
    WHEN nullif(o."geographicScope",'') IS NULL THEN TRUE
    WHEN ${nationwide} OR ${required} = '' THEN TRUE
    ELSE ${target} <> '' AND
      (strpos(${match}, ${target}) > 0 OR strpos(${target}, ${match}) > 0)
  END)`;
}

function certificationCheck(student: EligibilityStudent) {
  const values = student?.certifications?.map(normalizeEligibility);
  if (!values?.length) return Prisma.sql`TRUE`;
  // Every required certification must have an overlapping profile value.
  const target = normalized(Prisma.sql`r.value`);
  return Prisma.sql`(${noCertifications} OR NOT EXISTS (
    SELECT 1 FROM unnest(o."requiredCertifications") r(value)
    WHERE ${target} = '' OR NOT EXISTS (
      SELECT 1 FROM unnest(${values}::text[]) held(value)
      WHERE strpos(held.value, ${target}) > 0 OR strpos(${target}, held.value) > 0
    )
  ))`;
}

export function noEligibilityConflictSql(student: EligibilityStudent) {
  const grade = parseGradeLevelCode(student?.gradeYear);
  const age = student?.ageYears;
  const conditions = [];
  if (age != null) {
    conditions.push(Prisma.sql`(o."minimumAge" IS NULL OR o."minimumAge" <= ${age})
         AND (o."maximumAge" IS NULL OR o."maximumAge" >= ${age})`);
  }
  if (grade) {
    conditions.push(Prisma.sql`(${missingGrade} OR
       o."acceptedGradeLevels" @> ARRAY[${grade}::"GradeLevelCode"])`);
  }
  conditions.push(locationCheck(student), certificationCheck(student));
  return Prisma.sql`(${Prisma.join(conditions, " AND ")})`;
}

// These fields can prevent a strong match but never create a conflict.
export const noUnresolvedRequirementsSql = Prisma.sql`(o."minimumGpa" IS NULL
    AND nullif(o."residencyRequirement", '') IS NULL
    AND nullif(o."citizenshipRequirement", '') IS NULL
    AND o."workAuthorizationRequired" IS NOT TRUE
    AND nullif(o."requiredExperience", '') IS NULL
    AND o."parentPermissionRequired" IS NOT TRUE
    AND coalesce(cardinality(o."eligibilityUnknowns"), 0) = 0
    AND nullif(o."scheduleRequirements", '') IS NULL)`;

// On conflict-free rows, known age and grade provide the two mandatory
// confirmations. Specialty and type preferences never override an unknown.
export function allRequirementsKnownSql(student: EligibilityStudent) {
  if (student?.ageYears == null || !parseGradeLevelCode(student.gradeYear))
    return Prisma.sql`FALSE`;
  return Prisma.sql`(
    (o."minimumAge" IS NOT NULL OR o."maximumAge" IS NOT NULL)
    AND NOT (${missingGrade})
    AND ${noUnresolvedRequirementsSql}
    AND ${student.certifications?.length ? Prisma.sql`TRUE` : noCertifications}
    AND (nullif(o."geographicScope", '') IS NULL OR
      CASE WHEN ${nationwide} THEN ${isUsLocation(student.country)}
        ELSE ${Boolean(student.city || student.state || student.country)}
          AND concat_ws('',o.city,o.state,o.country) <> ''
      END)
  )`;
}

export function eligibilitySql(
  student: EligibilityStudent,
  category: EligibilityCategory,
) {
  const eligible = noEligibilityConflictSql(student);
  if (category === "NOT_ELIGIBLE") return Prisma.sql`NOT ${eligible}`;
  const known = allRequirementsKnownSql(student);
  if (category === "POSSIBLE_MATCH")
    return Prisma.sql`(${eligible} AND NOT ${known})`;
  return Prisma.sql`(${eligible} AND ${known})`;
}

export function eligibilityRankSql(student: EligibilityStudent) {
  return Prisma.sql`CASE
    WHEN NOT ${noEligibilityConflictSql(student)} THEN 2
    WHEN ${allRequirementsKnownSql(student)} THEN 0
    ELSE 1
  END`;
}
