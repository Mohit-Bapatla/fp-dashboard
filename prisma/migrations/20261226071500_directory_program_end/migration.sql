-- Rebuild only the three directory orderings owned by this branch.
-- The program's final date belongs in the index payload, never the sort key.
-- In a single transaction, check the previous definitions before replacement.
-- Allow temporary space for both sets. A busy site fails quickly on contention.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '90s';
DO $program_end$
DECLARE
  target_schema name := pg_catalog.current_schema();
BEGIN
  PERFORM set_config('lock_timeout', '3s', true);
  PERFORM set_config('statement_timeout', '90s', true);
  PERFORM set_config('search_path', pg_catalog.format('pg_catalog, %I, pg_temp', target_schema), true);

  CREATE INDEX "Opportunity_directory_recent_idx_next" ON "Opportunity"
  ("publishedAt" DESC, "createdAt" DESC, id ASC) INCLUDE ("organizationId", deadline, "endsAt")
  WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
    AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

  CREATE INDEX "Opportunity_directory_deadline_idx_next" ON "Opportunity"
  (deadline ASC NULLS LAST, "publishedAt" DESC, id ASC) INCLUDE ("organizationId", "endsAt")
  WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
    AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

  CREATE INDEX "Opportunity_directory_verified_idx_next" ON "Opportunity"
  ("lastVerifiedAt" DESC NULLS LAST, "publishedAt" DESC, id ASC) INCLUDE ("organizationId", deadline, "endsAt")
  WHERE visibility = 'PUBLIC_DIRECTORY' AND status = 'PUBLISHED'
    AND "verificationStatus" = 'VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING');

  IF (
    SELECT count(*)
    FROM pg_index a
    JOIN pg_class base ON base.oid = a.indexrelid
    JOIN pg_class fresh ON fresh.relname = base.relname || '_next'
                        AND fresh.relnamespace = base.relnamespace
    JOIN pg_index b ON b.indexrelid = fresh.oid
    WHERE a.indrelid = '"Opportunity"'::regclass AND b.indrelid = a.indrelid
      AND base.relname IN ('Opportunity_directory_recent_idx',
                           'Opportunity_directory_deadline_idx',
                           'Opportunity_directory_verified_idx')
      AND a.indisvalid AND b.indisvalid AND NOT a.indisunique
      AND NOT a.indisprimary AND NOT a.indisreplident AND NOT a.indisclustered
      AND a.indnkeyatts = b.indnkeyatts AND a.indclass = b.indclass
      AND a.indoption = b.indoption AND a.indcollation = b.indcollation
      AND pg_get_expr(a.indpred, a.indrelid) = pg_get_expr(b.indpred, b.indrelid)
      AND a.indkey::text || ' ' || (
        SELECT attnum FROM pg_attribute WHERE attrelid = a.indrelid AND attname = 'endsAt'
      )::text = b.indkey::text
  ) <> 3 THEN
    RAISE EXCEPTION 'Directory index definition changed. Stop and inspect.';
  END IF;

  DROP INDEX "Opportunity_directory_recent_idx";
  ALTER INDEX "Opportunity_directory_recent_idx_next" RENAME TO "Opportunity_directory_recent_idx";
  DROP INDEX "Opportunity_directory_deadline_idx";
  ALTER INDEX "Opportunity_directory_deadline_idx_next" RENAME TO "Opportunity_directory_deadline_idx";
  DROP INDEX "Opportunity_directory_verified_idx";
  ALTER INDEX "Opportunity_directory_verified_idx_next" RENAME TO "Opportunity_directory_verified_idx";
END
$program_end$;
