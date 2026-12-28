-- Revert only the optional administrative indexes in a single transaction.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';
DROP INDEX IF EXISTS "Opportunity_admin_title_idx";
DROP INDEX IF EXISTS "Opportunity_admin_queue_idx";
DROP INDEX IF EXISTS "Opportunity_admin_recent_idx";
