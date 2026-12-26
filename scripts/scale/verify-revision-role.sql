BEGIN;
DO $check$
BEGIN
 IF current_user <> 'fp_lab' OR inet_server_addr() IS NOT NULL OR current_database() NOT LIKE 'fp_scale_%' OR current_setting('listen_addresses') <> '' OR current_setting('data_directory') NOT LIKE '%/.scale/pg' THEN
   RAISE EXCEPTION 'Disposable lab required';
 END IF;
END $check$;
SET LOCAL ROLE fp_preview_runtime;
DO $test$
DECLARE start_value bigint;
BEGIN
 SELECT revision INTO STRICT start_value FROM "PublicCatalogRevision";
 IF has_table_privilege(current_user,'"PublicCatalogRevision"','DELETE,TRUNCATE,INSERT') THEN RAISE EXCEPTION 'Unexpected direct access'; END IF;
 UPDATE "PublicCatalogRevision" SET revision=666 WHERE id=1;
 IF FOUND THEN RAISE EXCEPTION 'Permitted changing revision outside a trigger'; END IF;
 UPDATE "Opportunity" SET "updatedAt"="updatedAt" WHERE id=(SELECT id FROM "Opportunity" LIMIT 1);
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing lab row'; END IF;
 UPDATE "PartnerOrganization" SET "updatedAt"="updatedAt" WHERE id=(SELECT id FROM "PartnerOrganization" LIMIT 1);
 IF NOT FOUND OR (SELECT revision FROM "PublicCatalogRevision") IS DISTINCT FROM start_value+2 THEN RAISE EXCEPTION 'Trigger failed'; END IF;
END $test$;
ROLLBACK;
