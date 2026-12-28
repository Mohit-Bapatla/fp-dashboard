-- Run only in a verified target, after reverting the recommendation readers.
-- The original table and all existing records are unchanged by this rollback.
SET LOCAL lock_timeout = '3s';
DROP INDEX IF EXISTS "Opportunity_directory_specialty_idx";
