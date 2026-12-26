#!/usr/bin/env bash
# Disposable, populated Unix-socket lab only. Run against an already-upgraded
# reader schema to test a complete downgrade followed by a clean upgrade.
source scripts/scale/lab.sh
fingerprint(){
  psql -X -v ON_ERROR_STOP=1 -At <<'SQL'
SELECT count(*),md5(string_agg(md5((to_jsonb(o)-'directorySearch')::text),'' ORDER BY o.id)) FROM "Opportunity" o;
SELECT count(*),md5(string_agg(md5(to_jsonb(p)::text),'' ORDER BY p.id)) FROM "PartnerOrganization" p;
SELECT count(*),md5(string_agg(md5(to_jsonb(a)::text),'' ORDER BY a.id)) FROM "Application" a;
SQL
}
for n in "${@:-1000}"; do
 lab_connect "$n"
 lab_guard
 echo "$n"
 lab_guard; psql -X -v ON_ERROR_STOP=1 -q -f scripts/scale/revision-role.sql
 before=$(fingerprint)
 printf '%s\n' "$before"
 for f in scripts/scale/revert-{directory-program-end,specialty,directory-search,revision}.sql; do
    lab_guard; time psql -X -v ON_ERROR_STOP=1 -1 -q -f "$f"
 done
 test "$before" = "$(fingerprint)" || exit 1
 for f in prisma/migrations/*_{catalog_revision,directory_search,directory_specialty,directory_program_end}/migration.sql; do
    lab_guard; time psql -X -v ON_ERROR_STOP=1 -1 -q -f "$f"
 done
 test "$before" = "$(fingerprint)" || exit 1
 lab_guard; psql -X -v ON_ERROR_STOP=1 -qc 'ANALYZE "Opportunity"'
 psql -X -v ON_ERROR_STOP=1 -Atc 'select count(*),pg_database_size(current_database()),pg_total_relation_size($$"Opportunity"$$) from "Opportunity"'
 lab_guard; psql -X -v ON_ERROR_STOP=1 -q -f scripts/scale/verify-revision-role.sql
 test "$before" = "$(fingerprint)" || exit 1
 echo "Preserved $n with runtime RLS"
done
