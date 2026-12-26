#!/usr/bin/env bash
# Run in a private, socket-backed build. Refuse hosts or data from elsewhere.
source scripts/scale/lab.sh
label="${1:?label}"
levels="${2:-1,10,25,50,100}"
size="${LAB_SIZE:-100000}"
[[ "$label" =~ ^[a-z0-9-]+$ && "$levels" =~ ^(1|10|25|50|100|250|500)(,(1|10|25|50|100|250|500))*$ ]]
lab_connect "$size"
lab_guard
[[ "$(psql -X -Atc "select count(*) from \"Opportunity\" where id like 'lab-%'")" == "$size" ]]
[[ "$(sysctl -n kern.memorystatus_vm_pressure_level)" == 1 ]]
[[ ! -e ".scale/$label-http.jsonl" && ! -e ".scale/$label-vitals.tsv" ]]
if lsof -nP -iTCP:34591 -sTCP:LISTEN >/dev/null;then exit 2;fi
samplePg(){
  psql -X -At -F $'\t' -c "select (select count(*) from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()),(select count(*) from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and state='active'),(select blks_hit from pg_stat_database where datname=current_database()),(select blks_read from pg_stat_database where datname=current_database()),coalesce(sum(calls),0),coalesce(sum(total_exec_time),0) from pg_stat_statements where dbid=(select oid from pg_database where datname=current_database()) and (query like '%\"Opportunity\"%' or query like '%\"PublicCatalogRevision\"%')"
}
bash scripts/scale/site.sh serve > ".scale/$label-server.log" 2>&1 &
server=$!
client=""
finishScaleProfile(){
  if [[ -n "$client" ]];then kill -INT "$client" 2>/dev/null || true; wait "$client" 2>/dev/null || true;fi
  kill -INT "$server" 2>/dev/null || true
  wait "$server" 2>/dev/null || true
}
trap finishScaleProfile EXIT
for i in {1..60};do
  kill -0 "$server"
  if grep -q 'Ready' ".scale/$label-server.log";then break;fi
  sleep .25
done
grep -q 'Ready' ".scale/$label-server.log"
[[ "$(lsof -nP -t -iTCP:34591 -sTCP:LISTEN)" == "$server" ]]
vitals=".scale/$label-vitals.tsv"
printf 'time\tpressure\tapp_rss_kib\tapp_cpu_pct\tclient_rss_kib\tclient_cpu_pct\tconnections\tactive\tpg_hits\tpg_reads\tcatalog_calls\tcatalog_ms\n' > "$vitals"
stats(){ ps -p "$1" -o rss=,%cpu= | awk '{print $1"\t"$2}'; }
capture(){
 local db
 pressure="$(sysctl -n kern.memorystatus_vm_pressure_level)"
 appstats="$(stats "$server")"
 db="$(samplePg)"
 procstats=$'0\t0'
 if [[ -n "$client" ]]; then procstats="$(stats "$client" || true)"; fi
 [[ -n "$procstats" ]] || procstats=$'0\t0'
 printf '%s\t%s\t%s\t%s\t%s\n' "$(date -u +%FT%TZ)" "$pressure" "$appstats" "$procstats" "$db" >> "$vitals"
 sockets="${db%%$'\t'*}"
 appmem="${appstats%%$'\t'*}"
 clientmem="${procstats%%$'\t'*}"
}
capture
[[ "$pressure" == 1 && "$sockets" -lt 8 ]]
LAB_LABEL="$label" LAB_LEVELS="$levels" node scripts/scale/http.mjs > ".scale/$label-http.log" 2>&1 &
client=$!
started=$SECONDS
warn=0
while kill -0 "$client" 2>/dev/null;do
 capture
 if [[ "$pressure" == 1 ]];then warn=0;else warn=$((warn+1));fi
 if (( warn>=2 || pressure>2 || appmem>1200000 || clientmem>525000 || sockets>24 || SECONDS-started>165 ));then
   echo "Stopped at resource threshold" >&2
   exit 3
 fi
 sleep 0.75
done
wait "$client"
client=""
capture
[[ -s ".scale/$label-http.jsonl" ]]
tail -1 "$vitals"
tail -10 ".scale/$label-http.log"
