#!/usr/bin/env bash
source scripts/scale/lab.sh
count_match_stats(){
 psql -X -Atc 'SELECT count(*) FROM pg_statistic_ext WHERE stxrelid=$$"Opportunity"$$::regclass AND stxname in ($$Opportunity_match_cost_stat$$,$$Opportunity_match_remote_stat$$,$$Opportunity_match_state_stat$$)'
}
match_identity(){
 psql -X -Atc 'SELECT count(*),md5(string_agg(id || "updatedAt"::text, $$,$$ ORDER BY id)),(SELECT revision FROM "PublicCatalogRevision" WHERE id=1) FROM "Opportunity"'
}
for size in 1000 10000 25000 50000 100000; do
 lab_connect "$size"
 lab_guard
 before="$(match_identity)"
 case "$(count_match_stats)" in
 0) lab_guard; psql -X -1 -q -v ON_ERROR_STOP=1 -f prisma/migrations/20261226060000_match_statistics/migration.sql ;;
 3) ;;
 *) exit 1 ;;
 esac
 test "$(count_match_stats)" = 3
 lab_guard
 psql -X -1 -q -v ON_ERROR_STOP=1 -f scripts/scale/revert-match-statistics.sql
 test "$(count_match_stats)" = 0
 test "$(match_identity)" = "$before"
 lab_guard
 time psql -X -1 -q -v ON_ERROR_STOP=1 -f prisma/migrations/20261226060000_match_statistics/migration.sql
 test "$(count_match_stats)" = 3
 test "$(match_identity)" = "$before"
 echo "Preserved rows, timestamps and revision at $size ($before)"
done
