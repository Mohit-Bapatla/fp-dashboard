#!/usr/bin/env bash
# Test only in the isolated, existing socket databases.
source scripts/scale/lab.sh
end_index_count() {
  psql -X -v ON_ERROR_STOP=1 -Atc 'SELECT count(*) FROM pg_indexes WHERE schemaname=$$public$$ AND tablename=$$Opportunity$$ AND indexname IN ($$Opportunity_directory_recent_idx$$,$$Opportunity_directory_deadline_idx$$,$$Opportunity_directory_verified_idx$$) AND indexdef LIKE $$%endsAt%$$'
}
end_fingerprint() {
  psql -X -v ON_ERROR_STOP=1 -Atc 'SELECT count(*),md5(string_agg(id || "updatedAt"::text,$$,$$ ORDER BY id)),(SELECT revision FROM "PublicCatalogRevision" WHERE id=1) FROM "Opportunity"'
}
forward=prisma/migrations/20261226071500_directory_program_end/migration.sql
for size in 1000 10000 25000 50000 100000; do
 lab_connect "$size"
 lab_guard
 before="$(end_fingerprint)"
 case "$(end_index_count)" in
 0) lab_guard; psql -X -1 -q -v ON_ERROR_STOP=1 -f "$forward" ;;
 3) ;;
 *) exit 1 ;;
 esac
 test "$(end_index_count)" = 3
 lab_guard
 psql -X -1 -q -v ON_ERROR_STOP=1 -f scripts/scale/revert-directory-program-end.sql
 test "$(end_index_count)" = 0
 test "$(end_fingerprint)" = "$before"
 lab_guard
 time psql -X -1 -q -v ON_ERROR_STOP=1 -f "$forward"
 test "$(end_index_count)" = 3
 test "$(end_fingerprint)" = "$before"
 echo "Preserved rows, timestamps and revision at $size ($before)"
done
