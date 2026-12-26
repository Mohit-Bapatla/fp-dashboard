-- The transaction commits a new token with the write. The app only reads
-- this singleton from a server connection. No public Data API policies.
SET LOCAL lock_timeout = '3s';
CREATE TABLE "PublicCatalogRevision" (
  id INTEGER NOT NULL DEFAULT 1,
  revision BIGINT NOT NULL DEFAULT 0,
  CONSTRAINT "PublicCatalogRevision_pkey" PRIMARY KEY (id),
  CONSTRAINT "PublicCatalogRevision_singleton" CHECK (id = 1)
);
ALTER TABLE "PublicCatalogRevision" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "PublicCatalogRevision" FROM PUBLIC;
-- The protected preview uses a constrained server role, distinct from
-- the owner. Its default DML grants do not confer RLS access. Allow only
-- reading the singleton and incrementing it from a catalog trigger. A
-- direct request from the same role cannot edit or remove the token.
DO $policies$
BEGIN
 IF to_regrole('fp_preview_runtime') IS NOT NULL THEN
   REVOKE ALL ON "PublicCatalogRevision" FROM fp_preview_runtime;
   GRANT SELECT, UPDATE(revision) ON "PublicCatalogRevision" TO fp_preview_runtime;
   CREATE POLICY fp_revision_read ON "PublicCatalogRevision"
     FOR SELECT TO fp_preview_runtime USING (id = 1);
   CREATE POLICY fp_revision_bump ON "PublicCatalogRevision"
     FOR UPDATE TO fp_preview_runtime USING (id = 1 AND pg_trigger_depth() > 0)
     WITH CHECK (id = 1 AND pg_trigger_depth() > 0);
 END IF;
END $policies$;
INSERT INTO "PublicCatalogRevision" DEFAULT VALUES;
CREATE FUNCTION fp_catalog_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE affected integer;
BEGIN
  EXECUTE format('UPDATE %I."PublicCatalogRevision" SET revision = revision + 1 WHERE id = 1', TG_TABLE_SCHEMA);
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'Missing catalog revision'; END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER fp_opportunity_revision AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE
 ON "Opportunity" FOR EACH STATEMENT EXECUTE FUNCTION fp_catalog_changed();
CREATE TRIGGER fp_host_revision AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE
 ON "PartnerOrganization" FOR EACH STATEMENT EXECUTE FUNCTION fp_catalog_changed();
REVOKE EXECUTE ON FUNCTION fp_catalog_changed() FROM PUBLIC;
