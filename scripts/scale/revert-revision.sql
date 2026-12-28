-- Revert the app readers first. Only the disposable aggregate token is lost.
SET LOCAL lock_timeout = '3s';
DROP TRIGGER fp_opportunity_revision ON "Opportunity";
DROP TRIGGER fp_host_revision ON "PartnerOrganization";
DROP FUNCTION fp_catalog_changed();
DROP TABLE "PublicCatalogRevision";
