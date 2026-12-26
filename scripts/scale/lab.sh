#!/usr/bin/env bash
# Source from the checkout to operate a per-checkout Unix-socket-only lab.
set -euo pipefail
umask 077
export LC_ALL=C
lab_root="$(cd "$(dirname "${BASH_SOURCE[0]}")"/../.. && pwd -P)"
cd "$lab_root"
unset PGSERVICE PGSERVICEFILE PGPASSWORD PGHOSTADDR PGOPTIONS PGPASSFILE PGSSLMODE DATABASE_URL DIRECT_URL VERCEL_ENV SUPABASE_URL
export PGHOST="$lab_root/.scale/sock" PGDATA="$lab_root/.scale/pg" PGUSER=fp_lab PGPORT=58417
export NEXT_TELEMETRY_DISABLED=1 EMAIL_NOTIFICATIONS_ENABLED=false
mkdir -p "$PGHOST"
chmod 700 "$PGHOST" .scale
lab_connect(){
  [[ "$1" =~ ^(1000|10000|25000|50000|100000|250000)$ ]] || return 1
  export PGDATABASE="fp_scale_$1"
  export DATABASE_URL="postgresql://fp_lab@localhost:$PGPORT/$PGDATABASE?host=$PGHOST"
  export DIRECT_URL="$DATABASE_URL"
}
lab_guard(){
  [[ "$PGHOST" == "$lab_root/.scale/sock" && "$PGDATA" == "$lab_root/.scale/pg" && "$PGDATABASE" =~ ^fp_scale_[0-9]+$ ]] &&
  [[ "$(psql -X -Atc "select current_database() || ':' || current_user || ':' || (inet_server_addr() is null)::text || ':' || current_setting('data_directory')")" == "$PGDATABASE:fp_lab:true:$PGDATA" ]] || { echo 'Wrong local cluster' >&2; exit 1; }
}
lab_start(){
  lab_connect "$1"
  if [[ ! -f "$PGDATA/PG_VERSION" ]]; then
    initdb -D "$PGDATA" --no-locale -E UTF8 -U "$PGUSER" --auth-local=trust --auth-host=reject >.scale/init.log
  fi
  if ! pg_ctl -D "$PGDATA" status >/dev/null 2>&1; then
    pg_ctl -D "$PGDATA" -o "-k '$PGHOST' -p $PGPORT -c listen_addresses='' -c unix_socket_permissions=0700 -c shared_buffers=128MB -c max_connections=32 -c shared_preload_libraries=pg_stat_statements" -l "$lab_root/.scale/pg.log" -w start
  fi
  [[ "$(psql -X -d postgres -Atc "select current_setting('data_directory') where inet_server_addr() is null and current_user='fp_lab'")" == "$PGDATA" ]] || exit 1
  if [[ -z "$(psql -X -d postgres -Atc "select datname from pg_database where datname='$PGDATABASE'")" ]]; then createdb "$PGDATABASE"; fi
  lab_guard
  if [[ "$(psql -X -Atc "select to_regclass('public.\"Opportunity\"') is null")" == t ]]; then
    # Apply the actual migration history including generated columns, RLS and triggers.
    for migration in prisma/migrations/*/migration.sql; do
      lab_guard
      psql -X -v ON_ERROR_STOP=1 -1 -q -f "$migration"
    done
    psql -X -v ON_ERROR_STOP=1 -qc 'CREATE EXTENSION IF NOT EXISTS pg_stat_statements'
  fi
  if [[ "$(psql -X -Atc 'select count(*) from "Opportunity"')" == 0 ]]; then
    lab_guard
    psql -X -v ON_ERROR_STOP=1 -v n="$1" -1 -q -f scripts/scale/seed.sql
    psql -X -v ON_ERROR_STOP=1 -qc ANALYZE
  fi
}
lab_stop(){ pg_ctl -D "$PGDATA" -m fast -w stop; }
