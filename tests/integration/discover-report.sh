#!/usr/bin/env bash
# Run from the repository root with local PostgreSQL tools and Python 3.
# The disposable server uses a private socket and never accepts TCP connections.
set -euo pipefail
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGUSER PGOPTIONS PGDATABASE
scratch=$(mktemp -d /tmp/fpvis.XXXXXX)
initdb --locale=C -E UTF8 -D "$scratch/data" >/dev/null
pg_ctl -D "$scratch/data" -l "$scratch/postgres.log" -o "-h '' -p 47653 -k $scratch" start >/dev/null
trap 'pg_ctl -D "$scratch/data" stop -m fast >/dev/null; rm -rf "$scratch"' EXIT
python3 - <<'PY' | psql -X -h "$scratch" -p 47653 -v ON_ERROR_STOP=1 -d postgres
from pathlib import Path
import re
s=Path("src/app/dashboard/admin/analytics/discover/page.tsx").read_text()
q1,q2=re.findall(r"`((?:WITH|with) .+?)`",s,re.S)
print("""begin;
set time zone 'UTC';
create temp table "DiscoverVisit"(day date, visitor text, event text,channel text,variant text,referral text,primary key(day,visitor,event));
insert into "DiscoverVisit" select current_date-9, i::text,e,'newsletter','A',null from generate_series(1,6) i cross join unnest(array['visit','entry','detail','registered','activated']) as e;
insert into "DiscoverVisit" select current_date-2, i::text,'visit','newsletter','A',null from generate_series(1,5) i;
insert into "DiscoverVisit" select current_date-1, i::text,e,'direct','B',null from generate_series(7,9) i cross join unnest(array['entry','visit','activated']) as e;
""")
print("create temp table funnel as "+q1+";")
print("create temp table retention as "+q2+";")
print("""table funnel; table retention;
do $$begin
assert (select registered=6 and activated=6 and visitors=9 from funnel where label='All');
assert (select count(*)=3 from funnel);
assert (select eligible=6 and returned=5 and active=8 from retention where n=7);
assert (select eligible=0 and returned=0 from retention where n=30);
assert (select eligible=6 and returned=0 from retention where n=1);
end$$;
rollback;""")
PY
