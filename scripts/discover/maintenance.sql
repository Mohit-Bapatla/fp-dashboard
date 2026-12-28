-- Install separately after schema migration. No network, email or publication.
CREATE SCHEMA IF NOT EXISTS fp_ops;
REVOKE ALL ON SCHEMA fp_ops FROM PUBLIC;
CREATE OR REPLACE FUNCTION fp_ops.refresh_directory() RETURNS jsonb
LANGUAGE plpgsql SET search_path = pg_catalog, public SET timezone = 'UTC' AS $job$
DECLARE
  stamp date := current_date;
  job text := 'directory-'||stamp;
  report jsonb;
  edits integer;
  current_visits integer;
  previous_visits integer;
  weekly boolean;
  monthly boolean;
BEGIN
  IF NOT pg_try_advisory_xact_lock(47482153) THEN RETURN '{"busy":true}'; END IF;
  SELECT summary INTO report FROM "DiscoverRun" WHERE id=job AND status='ok';
  IF FOUND THEN RETURN report; END IF;
  weekly := NOT EXISTS (SELECT FROM "DiscoverRun" WHERE id LIKE 'directory-%' AND status='ok' AND started>=date_trunc('week',now()));
  monthly := NOT EXISTS (SELECT FROM "DiscoverRun" WHERE id LIKE 'directory-%' AND status='ok' AND started>=date_trunc('month',now()));
  WITH candidates AS (
    SELECT id,status, "availabilityStatus",deadline,"opensAt", "updatedAt",
       deadline IS NOT NULL AND deadline<stamp AS expired
    FROM "Opportunity" WHERE EXISTS (SELECT FROM "PartnerOrganization" h WHERE h.id="organizationId" AND h."verificationStatus"='VERIFIED' AND NOT h."isSystemPlaceholder") AND visibility='PUBLIC_DIRECTORY' AND status='PUBLISHED'
      AND "verificationStatus"='VERIFIED' AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING')
      AND (deadline<stamp OR ("availabilityStatus"='OPENING_SOON' AND (deadline IS NULL OR deadline>=now()) AND "opensAt"<=now() AND "opensAt">=now()-interval '1 day' AND "verificationNotes" LIKE '%[auto-open]%'))
    FOR UPDATE
  ), changed AS (
    UPDATE "Opportunity" o SET status=CASE WHEN c.expired THEN 'CLOSED' ELSE c.status END,
      "availabilityStatus"=CASE WHEN c.expired THEN 'EXPIRED'::"OpportunityAvailabilityStatus" ELSE 'OPEN' END,
      "updatedAt"=now()
    FROM candidates c WHERE o.id=c.id
    RETURNING o.id,to_jsonb(c) AS prev,jsonb_build_object('status',o.status,'availabilityStatus',o."availabilityStatus",'updatedAt',o."updatedAt") AS next
  )
  INSERT INTO "DiscoverRevision"(id,"opportunityId",kind,before,after)
    SELECT job||':'||id,id,'calendar',prev,next FROM changed;
  GET DIAGNOSTICS edits=ROW_COUNT;
  DELETE FROM "DiscoverVisit" WHERE day<stamp-63;
  WITH inventory AS (
    SELECT * FROM "Opportunity" WHERE EXISTS (SELECT FROM "PartnerOrganization" h WHERE h.id="organizationId" AND h."verificationStatus"='VERIFIED' AND NOT h."isSystemPlaceholder") AND visibility='PUBLIC_DIRECTORY' AND status='PUBLISHED' AND "verificationStatus"='VERIFIED'
  )
  SELECT jsonb_build_object(
    'transitions',edits,'published',count(*) FILTER(WHERE (deadline IS NULL OR deadline>=now()) AND "availabilityStatus" IN ('OPEN','OPENING_SOON','ROLLING')),'due',count(*) FILTER(WHERE "nextVerificationAt" IS NULL OR "nextVerificationAt"<=now()),
    'noOpeningDate',count(*) FILTER(WHERE "availabilityStatus"='OPENING_SOON' AND "opensAt" IS NULL),
    'unconfirmedOpening',count(*) FILTER(WHERE "availabilityStatus"='OPENING_SOON' AND "opensAt"<=now()),
    'urgent',count(*) FILTER(WHERE deadline::date BETWEEN stamp AND stamp+7),
    'weekly',CASE WHEN weekly THEN jsonb_build_object(
       'possibleDuplicates',(SELECT count(*) FROM (SELECT 1 FROM inventory GROUP BY "organizationId",lower(trim(title)) HAVING count(*)>1) d),
       'missingPay',count(*) FILTER(WHERE "paidStatus" IS NULL),
       'missingEligibility',count(*) FILTER(WHERE nullif(trim("eligibilityRequirements"),'') IS NULL),
       'missingWebsites',(SELECT count(*) FROM "PartnerOrganization" WHERE website IS NULL),
       'visitors',(SELECT count(DISTINCT visitor) FROM "DiscoverVisit" WHERE event='visit' AND day>=stamp-7 AND day<stamp),
       'priorVisitors',(SELECT count(DISTINCT visitor) FROM "DiscoverVisit" WHERE event='visit' AND day>=stamp-14 AND day<stamp-7),
       'channels',(SELECT jsonb_object_agg(channel,n) FROM (SELECT channel,count(DISTINCT visitor) n FROM "DiscoverVisit" WHERE event='visit' AND day>=stamp-7 AND day<stamp GROUP BY channel HAVING count(DISTINCT visitor)>=5) v),
       'zeroSearch',(SELECT count(*) FROM "RecommendationEvent" WHERE "createdAt">=stamp-7 AND "createdAt"<stamp AND "eventType"='SEARCH_RESULTS' AND "resultCount"=0)
    ) END,
    'monthly',CASE WHEN monthly THEN jsonb_build_object(
       'byState',(SELECT jsonb_object_agg(k,n) FROM (SELECT coalesce(state,'Unknown') k,count(*) n FROM inventory GROUP BY 1) s),
       'byType',(SELECT jsonb_object_agg(k,n) FROM (SELECT type k,count(*) n FROM inventory GROUP BY 1) s),
       'missingAgeAndGrade',count(*) FILTER(WHERE "minimumAge" IS NULL AND cardinality("acceptedGradeLevels")=0),
       'sourceIssues',(SELECT count(*) FROM "DiscoverSource" WHERE state<>'HEALTHY'),
       'olderThan30Days',count(*) FILTER(WHERE "lastVerifiedAt" IS NULL OR "lastVerifiedAt"<stamp-30)
    ) END
  ) INTO report FROM inventory;
  IF weekly THEN
    current_visits := (report#>>'{weekly,visitors}')::integer;
    previous_visits := (report#>>'{weekly,priorVisitors}')::integer;
    report := jsonb_set(report,'{weekly}',(report->'weekly') || jsonb_build_object(
      'visitorTrend', CASE WHEN least(current_visits,previous_visits)<5 THEN 'Insufficient comparable data'
         WHEN current_visits>previous_visits THEN 'Increased'
         WHEN current_visits<previous_visits THEN 'Decreased' ELSE 'Stable' END,
      'visitors',CASE WHEN current_visits>=5 THEN current_visits END,
      'priorVisitors',CASE WHEN previous_visits>=5 THEN previous_visits END,
      'leadingChannel',(SELECT key FROM jsonb_each_text(nullif(report#>'{weekly,channels}','null')) ORDER BY value::int DESC,key LIMIT 1),
      'priority',CASE WHEN (report->>'urgent')::int>0 THEN 'Recheck host cutoffs and capacity for listings closing within seven days.'
         WHEN (report#>>'{weekly,zeroSearch}')::int>0 THEN 'Review unmatched search categories and filter combinations.'
         WHEN (report->>'due')::int>0 THEN 'Refresh overdue sources before adding new listings.'
         WHEN (report#>>'{weekly,missingPay}')::int>0 THEN 'Check host terms for missing cost or compensation details.'
         ELSE 'Compare coverage and opt-in activation across channels.' END
    ));
  END IF;
  INSERT INTO "DiscoverRun"(id,status,summary) VALUES(job,'ok',report)
    ON CONFLICT(id) DO UPDATE SET status='ok',summary=excluded.summary,started=now();
  RETURN report;
EXCEPTION WHEN OTHERS THEN
  report:=jsonb_build_object('databaseError',SQLSTATE);
  INSERT INTO "DiscoverRun"(id,status,summary) VALUES(job,'failed',report)
    ON CONFLICT(id) DO UPDATE SET summary=excluded.summary,status='failed',started=now();
  INSERT INTO "Notification"(id,"userId",title,body,"actionUrl","deduplicationKey")
    SELECT job||':'||id,id,'Directory check failed','Check the Discover run history for the database error code.',
    '/dashboard/admin/analytics/discover',job||':'||id FROM "User" WHERE role IN ('ADMIN','SUPER_ADMIN')
    ON CONFLICT DO NOTHING;
  RETURN report;
END $job$;
REVOKE ALL ON FUNCTION fp_ops.refresh_directory() FROM PUBLIC;

-- Reversal requires an exact revision ID and the original post-change timestamp.
CREATE OR REPLACE FUNCTION fp_ops.reverse_calendar(revision_id text) RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog, public SET timezone = 'UTC' AS $undo$
DECLARE
 r "DiscoverRevision"%rowtype;
 restored jsonb;
BEGIN
 SELECT * INTO STRICT r FROM "DiscoverRevision" WHERE id=revision_id AND kind='calendar' FOR UPDATE;
 UPDATE "Opportunity" o SET
   status=(r.before->>'status')::"OpportunityStatus",
   "availabilityStatus"=(r.before->>'availabilityStatus')::"OpportunityAvailabilityStatus",
   "updatedAt"=now()
 WHERE o.id=r."opportunityId" AND o."updatedAt"=(r.after->>'updatedAt')::timestamp
   AND o.status::text=r.after->>'status' AND o."availabilityStatus"::text=r.after->>'availabilityStatus'
   AND o.visibility='PUBLIC_DIRECTORY' AND o."verificationStatus"='VERIFIED'
 RETURNING jsonb_build_object('status',o.status,'availabilityStatus',o."availabilityStatus",'updatedAt',o."updatedAt") INTO restored;
 IF NOT FOUND THEN RAISE EXCEPTION 'Listing changed since run, reconcile manually'; END IF;
 INSERT INTO "DiscoverRevision"(id,"opportunityId",kind,before,after)
 VALUES('reverse-'||revision_id,r."opportunityId",'reversal',r.after,restored);
END $undo$;
REVOKE ALL ON FUNCTION fp_ops.reverse_calendar(text) FROM PUBLIC;
