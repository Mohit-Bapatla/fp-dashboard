-- Supports the bounded student recommendation and related-listing queries.
-- Always confirm full, trimmed specialty equality after the prefix lookup.
-- On a large catalog, apply in a quiet maintenance window as a transaction.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '90s';

CREATE INDEX "Opportunity_directory_specialty_idx" ON "Opportunity"
  (left(lower(btrim(specialty)), 64), type)
WHERE visibility='PUBLIC_DIRECTORY' AND status='PUBLISHED'
  AND "verificationStatus"='VERIFIED'
  AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING')
  AND specialty IS NOT NULL;
