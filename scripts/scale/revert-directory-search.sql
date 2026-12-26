-- Run in one transaction only AFTER the prior application has been restored
-- and the operator has confirmed an isolated staging or disposable lab target.
-- No catalog row, application, bookmark, privilege or history table is removed.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '120s';
DROP INDEX "Opportunity_directory_type_idx";
DROP INDEX "Opportunity_directory_verified_idx";
DROP INDEX "Opportunity_directory_deadline_idx";
DROP INDEX "Opportunity_directory_recent_idx";
DROP INDEX "PartnerOrganization_directory_name_idx";
DROP INDEX "Opportunity_directory_text_idx";
ALTER TABLE "Opportunity" DROP COLUMN "directorySearch";
