-- A local reproduction of the staging server privileges. Never create roles
-- or grant new privileges on any hosted cluster with this fixture.
BEGIN;
DO $check$
BEGIN
 IF current_user <> 'fp_lab' OR inet_server_addr() IS NOT NULL OR current_database() NOT LIKE 'fp_scale_%' OR current_setting('listen_addresses') <> '' OR current_setting('data_directory') NOT LIKE '%/.scale/pg' THEN
  RAISE EXCEPTION 'Disposable lab required';
 END IF;
 IF to_regrole('fp_preview_runtime') IS NULL THEN
  CREATE ROLE fp_preview_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS;
 END IF;
END $check$;
GRANT SELECT,UPDATE ON "Opportunity","PartnerOrganization" TO fp_preview_runtime;
COMMIT;
