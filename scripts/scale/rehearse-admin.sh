#!/usr/bin/env bash
source scripts/scale/lab.sh
for n in 1000 10000 25000 50000 100000;do
 lab_connect "$n";lab_guard
 current="$(psql -X -Atc 'select count(*) from pg_indexes where schemaname=$$public$$ and indexname like $$Opportunity_admin_%$$')"
 before="$(psql -X -Atc 'select count(*),md5(string_agg(id || "updatedAt"::text, $$,$$ order by id)) from "Opportunity"')"
 if [[ "$current" == "0" ]]; then
  lab_guard; psql -X -1 -q -v ON_ERROR_STOP=1 -f prisma/migrations/20261226054000_admin_pages/migration.sql
 else
  test "$current" = "3"
 fi
 lab_guard; psql -X -1 -q -v ON_ERROR_STOP=1 -f scripts/scale/revert-admin-pages.sql
 lab_guard; time psql -X -1 -q -v ON_ERROR_STOP=1 -f prisma/migrations/20261226054000_admin_pages/migration.sql
 test "$(psql -X -Atc 'select count(*),md5(string_agg(id || "updatedAt"::text, $$,$$ order by id)) from "Opportunity"')" = "$before"
 test "$(psql -X -Atc 'select count(*) from pg_indexes where schemaname=$$public$$ and indexname like $$Opportunity_admin_%$$')" = "3"
 echo "Preserved $n with admin indexes"
done
