-- psql, isolated lab only. Requires a loaded review fixture and maintenance.sql.
BEGIN;
DO $tests$
DECLARE
  target text;
  result jsonb;
  prev bigint;
BEGIN
 IF current_database()<>'fp_discover_lab' OR inet_server_addr() IS NOT NULL THEN RAISE EXCEPTION 'Local socket only'; END IF;
 SELECT id INTO STRICT target FROM "Opportunity" WHERE status='PUBLISHED' AND "verificationStatus"='VERIFIED' LIMIT 1;
 DELETE FROM "DiscoverRun" WHERE id LIKE 'directory-%';
 UPDATE "Opportunity" SET deadline=current_date-1 WHERE id=target;
 SELECT count(*) INTO prev FROM "DiscoverRevision";
 result:=fp_ops.refresh_directory();
 IF result->>'transitions' IS DISTINCT FROM '1' OR (SELECT status FROM "Opportunity" WHERE id=target)<>'CLOSED' THEN RAISE EXCEPTION 'Expiry %',result; END IF;
 IF fp_ops.refresh_directory() IS DISTINCT FROM result OR (SELECT count(*) FROM "DiscoverRevision")<>prev+1 THEN RAISE EXCEPTION 'Non-idempotent'; END IF;
 PERFORM fp_ops.reverse_calendar('directory-'||current_date||':'||target);
 IF (SELECT status FROM "Opportunity" WHERE id=target)<>'PUBLISHED' THEN RAISE EXCEPTION 'Reverse failed'; END IF;
 DELETE FROM "DiscoverRevision" WHERE "opportunityId"=target;
 DELETE FROM "DiscoverRun" WHERE id LIKE 'directory-%';
 UPDATE "Opportunity" SET status='PUBLISHED',"availabilityStatus"='OPENING_SOON',"verificationNotes"=null,deadline=now()+interval '7 days',"opensAt"=now()-interval '3 hours' WHERE id=target;
 IF fp_ops.refresh_directory()->>'transitions' IS DISTINCT FROM '0' THEN RAISE EXCEPTION 'Opened without approval'; END IF;
 DELETE FROM "DiscoverRun" WHERE id LIKE 'directory-%';
 UPDATE "Opportunity" SET "verificationNotes"='[auto-open]' WHERE id=target;
 result:=fp_ops.refresh_directory(); IF result->>'transitions' IS DISTINCT FROM '1' OR (SELECT "availabilityStatus" FROM "Opportunity" WHERE id=target)<>'OPEN' THEN RAISE EXCEPTION 'Approved opening failed %',result; END IF;
END $tests$;
ROLLBACK;
