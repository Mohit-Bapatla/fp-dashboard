#!/usr/bin/env bash
source scripts/scale/lab.sh
lab_start 1000
export PGDATABASE=fp_scale_101
export DATABASE_URL="postgresql://fp_lab@localhost:$PGPORT/$PGDATABASE?host=$PGHOST" DIRECT_URL="postgresql://fp_lab@localhost:$PGPORT/$PGDATABASE?host=$PGHOST"
if [[ -z "$(psql -X -d postgres -Atc "select datname from pg_database where datname='$PGDATABASE'")" ]]; then
 createdb "$PGDATABASE"
 lab_guard
 for migration in prisma/migrations/*/migration.sql; do
  lab_guard
  psql -X -v ON_ERROR_STOP=1 -1 -q -f "$migration"
 done
fi
lab_guard
for file in "$@";do
 [[ "$file" = */local-*.sql ]] || exit 1
 lab_guard
 psql -X -v ON_ERROR_STOP=1 -1 -X -f "$file"
done
