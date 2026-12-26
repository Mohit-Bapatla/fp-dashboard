import "server-only";
import { randomUUID } from "node:crypto";
import type { EmbeddingResult } from "@/lib/ai/embeddings";
import { Prisma } from "@/generated/prisma/client";
import type { EmbeddingEntityType } from "@/generated/prisma/enums";

// Keep these labels and trimming rules identical to embedding-content.ts.
// Only the label precedes a value, so String.trim removes trailing spaces
// from each line without changing whitespace inside the value.
const whitespace =
  "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";

function line(label: string, value: Prisma.Sql, required = false) {
  const present = required ? value : Prisma.sql`nullif(${value},'')`;
  return Prisma.sql`rtrim(${label + ": "}::text || ${present},${whitespace})`;
}

function list(label: string, value: Prisma.Sql, types = false) {
  const items = Prisma.sql`array_to_string(${value},', ','')`;
  const formatted = types
    ? Prisma.sql`replace(lower(${items} COLLATE "C"),'_',' ')`
    : items;
  return Prisma.sql`CASE WHEN cardinality(${value})>0 THEN ${line(label, formatted, true)} END`;
}

function lines(...items: Prisma.Sql[]) {
  return Prisma.sql`concat_ws(chr(10), ${Prisma.join(items)})`;
}

// Preserve the original non-placeholder/public scope for staff maintenance.
// A candidate is never permission to publish or display its source record.
export const embeddingSources = {
  OPPORTUNITY: {
    from: Prisma.sql`FROM "Opportunity" x JOIN "PartnerOrganization" org ON org.id=x."organizationId"`,
    where: Prisma.sql`x.visibility='PUBLIC_DIRECTORY' AND NOT org."isSystemPlaceholder"`,
    text: lines(
      line("Title", Prisma.sql`x.title`, true),
      line(
        "Type",
        Prisma.sql`replace(lower(x.type::text COLLATE "C"),'_',' ')`,
        true,
      ),
      line("Specialty", Prisma.sql`x.specialty`),
      line("Location", Prisma.sql`x.location`),
      line("Format", Prisma.sql`x."remoteType"`),
      line("Paid status", Prisma.sql`x."paidStatus"`),
      line("Description", Prisma.sql`x.description`),
      line("Eligibility", Prisma.sql`x."eligibilityRequirements"`),
      line("Application instructions", Prisma.sql`x."applicationInstructions"`),
    ),
  },
  STUDENT_PROFILE: {
    from: Prisma.sql`FROM "StudentProfile" x`,
    where: Prisma.sql`TRUE`,
    text: lines(
      list("Interested specialties", Prisma.sql`x."interestedSpecialties"`),
      list(
        "Preferred opportunity types",
        Prisma.sql`x."opportunityTypes"`,
        true,
      ),
      line("Location preference", Prisma.sql`x."locationPreference"`),
      line("Remote preference", Prisma.sql`x."remotePreference"`),
      list("Availability", Prisma.sql`x.availability`),
      line("Career goals", Prisma.sql`x."careerGoals"`),
    ),
  },
  RESUME: {
    from: Prisma.sql`FROM "Resume" x`,
    where: Prisma.sql`TRUE`,
    text: lines(
      line("Resume summary", Prisma.sql`x."parsedSummary"`),
      list("Skills", Prisma.sql`x."extractedSkills"`),
      list("Education", Prisma.sql`x."extractedEducation"`),
      list("Experience", Prisma.sql`x."extractedExperience"`),
      list("Certifications", Prisma.sql`x."extractedCertifications"`),
    ),
  },
  PARTNER_ORGANIZATION: {
    from: Prisma.sql`FROM "PartnerOrganization" x`,
    where: Prisma.sql`NOT x."isSystemPlaceholder"`,
    text: lines(
      line("Organization", Prisma.sql`x.name`, true),
      line("Type", Prisma.sql`x.type`),
      line("Description", Prisma.sql`x.description`),
      line("Location", Prisma.sql`x.location`),
      line("Healthcare focus", Prisma.sql`x."healthcareFocus"`),
      list("Specialty areas", Prisma.sql`x."specialtyAreas"`),
    ),
  },
} satisfies Record<
  EmbeddingEntityType,
  { from: Prisma.Sql; where: Prisma.Sql; text: Prisma.Sql }
>;

export const embeddingTypes = Object.keys(
  embeddingSources,
) as EmbeddingEntityType[];
export function sourceHashSql(text: Prisma.Sql) {
  return Prisma.sql`encode(sha256(convert_to(${text},'UTF8')),'hex')`;
}
function groupCoverage(entityType: EmbeddingEntityType) {
  const { from, where, text } = embeddingSources[entityType];
  // Only hash source content for records which actually have an embedding.
  // Empty deployments can use a cheap count and an empty inner join.
  const empty =
    entityType === "STUDENT_PROFILE" || entityType === "RESUME"
      ? Prisma.sql`(SELECT count(*) ${from} WHERE ${where} AND ${text}='')`
      : Prisma.sql`0::bigint`;
  return Prisma.sql`SELECT
    ${empty} AS empty,
    (SELECT count(*) ${from} WHERE ${where}) AS total,
    count(*) AS present,
    count(*) FILTER (WHERE e."contentHash"<>${sourceHashSql(text)}) AS stale
    ${from} JOIN "EmbeddingRecord" e ON e."entityType"=${entityType}::"EmbeddingEntityType" AND e."entityId"=x.id
    WHERE ${where} AND e."contentHash"<>''`;
}
export const coverageSql = Prisma.sql`SELECT sum(total)::int AS total,
 sum(empty)::int AS "noContent", sum(total-present)::int AS missing, sum(stale)::int AS stale,
 sum(present-stale)::int AS "upToDate"
 FROM (${Prisma.join(embeddingTypes.map(groupCoverage), " UNION ALL ")}) counts`;

export const refreshLimit = 8;
export type Candidate = {
  entityType: EmbeddingEntityType;
  entityId: string;
  content: string;
  previous: string | null;
};
export function pendingSql(entityType: EmbeddingEntityType, limit: number) {
  const { from, where, text } = embeddingSources[entityType];
  return Prisma.sql`SELECT ${entityType}::text AS "entityType",x.id AS "entityId",
     ${text} AS content,e."contentHash" AS previous
     ${from} LEFT JOIN "EmbeddingRecord" e
       ON e."entityType"=${entityType}::"EmbeddingEntityType" AND e."entityId"=x.id
     WHERE ${where}
       AND (e."contentHash" IS NULL OR e."contentHash"<>${sourceHashSql(text)})
       AND ${text}<>''
     ORDER BY x.id ASC LIMIT ${limit}`;
}

export const leaseAction = "EMBEDDINGS_REFRESH_BATCH";
export const leaseKey = "staff:embedding-refresh";
const utc = Prisma.sql`(statement_timestamp() AT TIME ZONE 'UTC')`;
export function leaseSql(id: string) {
  return Prisma.sql`
   INSERT INTO "ActionRateLimit" (id, key, action, "windowStart", "expiresAt", "updatedAt")
   VALUES (${id},${leaseKey},${leaseAction},${utc},${utc}+interval '60 seconds',${utc})
   ON CONFLICT (key,action) DO UPDATE SET
      id=EXCLUDED.id,"windowStart"=EXCLUDED."windowStart",
      "expiresAt"=EXCLUDED."expiresAt","updatedAt"=EXCLUDED."updatedAt"
   WHERE "ActionRateLimit"."expiresAt" <= ${utc}
   RETURNING id`;
}
export function activeLeaseSql(lease: string, actorId: string) {
  return Prisma.sql`SELECT lease.id FROM "ActionRateLimit" lease JOIN "User" actor ON actor.id=${actorId}
     WHERE lease.id=${lease} AND lease.key=${leaseKey} AND lease.action=${leaseAction}
       AND lease."expiresAt" > ${utc} AND actor.role IN ('STAFF','ADMIN','SUPER_ADMIN')
     FOR UPDATE OF lease FOR SHARE OF actor`;
}
export function writeEmbeddingSql(
  candidate: Candidate,
  vector: Extract<EmbeddingResult, { available: true }>,
) {
  const { from, where, text } = embeddingSources[candidate.entityType];
  // Recheck content and access after the request. Never write a stale
  // profile vector if a student has edited or removed their source.
  return Prisma.sql`
       WITH current_source AS (
         SELECT x.id ${from}
         WHERE x.id=${candidate.entityId} AND ${where} AND ${sourceHashSql(text)}=${vector.contentHash}
         FOR SHARE
       )
       INSERT INTO "EmbeddingRecord" AS existing
         (id,"entityType","entityId","contentHash",dimensions,embedding,model,"updatedAt")
       SELECT ${randomUUID()},${candidate.entityType}::"EmbeddingEntityType",id,${vector.contentHash},
           ${vector.dimensions},${JSON.stringify(vector.embedding)}::jsonb,${vector.model},${utc}
       FROM current_source
       ON CONFLICT ("entityType","entityId") DO UPDATE SET
          "contentHash"=EXCLUDED."contentHash",dimensions=EXCLUDED.dimensions,
          embedding=EXCLUDED.embedding,model=EXCLUDED.model,"updatedAt"=EXCLUDED."updatedAt"
       WHERE existing."contentHash"=${candidate.previous}`;
}
