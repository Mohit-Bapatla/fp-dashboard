-- PostgreSQL 16. Run before deploying readers. Use a maintenance window for
-- large catalogs: adding a STORED column rewrites the table and its indexes.
-- Bound lock acquisition so an occupied dashboard cannot queue a long rewrite.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '120s';

-- Restrict the generated document to preparable public catalog records.
-- Deadlines and host status remain live predicates at read time. In particular,
-- none of the private, administrative or student-owned fields enter the index.
-- Keep lexing cost bounded even for an abnormally large imported description.
ALTER TABLE "Opportunity" ADD COLUMN "directorySearch" tsvector
  GENERATED ALWAYS AS (
    CASE WHEN visibility = 'PUBLIC_DIRECTORY'
          AND status = 'PUBLISHED'
          AND "verificationStatus" = 'VERIFIED'
          AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING')
    THEN
      setweight(to_tsvector('pg_catalog.english',
        left(title, 1024) || ' ' || left(coalesce(specialty, ''), 1024) || ' ' ||
        CASE type
          WHEN 'INTERNSHIP' THEN 'internship'
          WHEN 'RESEARCH' THEN 'research'
          WHEN 'SHADOWING' THEN 'shadowing'
          WHEN 'VOLUNTEERING' THEN 'volunteering'
          WHEN 'MENTORSHIP' THEN 'mentorship'
          WHEN 'EVENT' THEN 'event'
          WHEN 'PROGRAM' THEN 'program'
          ELSE ''
        END), 'A') ||
      setweight(to_tsvector('pg_catalog.english',
        left(coalesce("shortDescription", ''), 4096) || ' ' ||
        left(coalesce("cycleLabel", ''), 256) || ' ' ||
        left(coalesce(location, ''), 1024) || ' ' ||
        left(coalesce(city, ''), 256) || ' ' ||
        left(coalesce(state, ''), 256) || ' ' ||
        left(coalesce(country, ''), 256) || ' ' ||
        left(coalesce("paidStatus", ''), 256) || ' ' ||
        left(coalesce("remoteType", ''), 256)), 'B') ||
      setweight(to_tsvector('pg_catalog.english',
        left(coalesce(description, ''), 32768)), 'C') ||
      setweight(to_tsvector('pg_catalog.english',
        left(coalesce("eligibilityRequirements", ''), 8192) || ' ' ||
        left(coalesce("applicationInstructions", ''), 8192) || ' ' ||
        left(coalesce("scheduleRequirements", ''), 4096)), 'D')
    END
  ) STORED;

CREATE INDEX "Opportunity_directory_text_idx" ON "Opportunity" USING gin ("directorySearch")
WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
  AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

-- Keep names in the authoritative host table. A rename needs no per-listing
-- writes and immediately changes the next name search.
CREATE INDEX "PartnerOrganization_directory_name_idx" ON "PartnerOrganization"
USING gin (to_tsvector('pg_catalog.english', name))
WHERE "verificationStatus" = 'VERIFIED' AND NOT "isSystemPlaceholder";

-- Stable key order and narrow visibility probes on the first and deep pages.
CREATE INDEX "Opportunity_directory_recent_idx" ON "Opportunity"
("publishedAt" DESC, "createdAt" DESC, id ASC) INCLUDE ("organizationId", deadline)
WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
  AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

CREATE INDEX "Opportunity_directory_deadline_idx" ON "Opportunity"
(deadline ASC NULLS LAST, "publishedAt" DESC, id ASC) INCLUDE ("organizationId")
WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
  AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

CREATE INDEX "Opportunity_directory_verified_idx" ON "Opportunity"
("lastVerifiedAt" DESC NULLS LAST, "publishedAt" DESC, id ASC) INCLUDE ("organizationId", deadline)
WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
  AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

-- These are unbounded text fields in older imports. Index only bounded
-- prefixes and always recheck the full value in the query.
CREATE INDEX "Opportunity_directory_type_idx" ON "Opportunity"
(type, left(btrim("paidStatus"), 64), left(btrim("remoteType"), 64)) INCLUDE ("organizationId", deadline)
WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
  AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');
