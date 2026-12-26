-- psql -1 with n supplied by lab.sh. Refuse all non-lab targets.
DO $$ BEGIN
 IF current_database() !~ '^fp_scale_[0-9]+$' OR current_user <> 'fp_lab'
   OR inet_server_addr() IS NOT NULL OR current_setting('listen_addresses') <> ''
   OR current_setting('data_directory') NOT LIKE '%/.scale/pg'
   OR EXISTS(SELECT FROM "Opportunity")
 THEN RAISE EXCEPTION 'Not a fresh isolated FP lab'; END IF;
END $$;
INSERT INTO "PartnerOrganization"(id,name,website,"verificationStatus","isSystemPlaceholder","updatedAt")
SELECT 'host-'||i,'Teaching Hospital '||i,'https://host-'||i||'.example.org',
 (CASE WHEN i%41=0 THEN 'UNVERIFIED' ELSE 'VERIFIED' END)::"PartnerVerificationStatus",i%113=0,now()
 FROM generate_series(1,:n/5) i;

INSERT INTO "Opportunity"(id,"organizationId",title,description,"shortDescription",type,specialty,status,
 "verificationStatus","availabilityStatus","isRolling","opensAt",deadline,"lastVerifiedAt","nextVerificationAt",
 "publishedAt","createdAt","updatedAt","officialSourceUrl","officialApplicationUrl",
 city,state,country,location,"remoteType","paidStatus","cycleLabel","minimumAge","maximumAge",
 "acceptedGradeLevels","requiredCertifications","eligibilityRequirements","geographicScope","scheduleRequirements","applicationInstructions")
SELECT 'lab-'||i,'host-'||(1+((i::bigint*733)%(:n/5))),
 concat_ws(' ',specialty,'Summer',initcap(kind),'Cohort',i),
 CASE WHEN i%29<>0 THEN concat('Work with a medical team in ',city,' on ',specialty,'. ',
 repeat('Students attend rounds, learn clinical skills and discuss findings with a mentor. ',1+i%20),
 md5(i::text)) END,
 'Learn from a mentor in '||specialty||' at a teaching hospital in '||city||'.',
 kind::"OpportunityType",specialty,
 (CASE WHEN i%17=0 THEN 'ARCHIVED' WHEN i%13=0 THEN 'PENDING_APPROVAL' WHEN i%31=0 THEN 'DRAFT' ELSE 'PUBLISHED' END)::"OpportunityStatus",
 (CASE WHEN i%13=0 OR i%31=0 OR i%43=0 THEN 'NEEDS_REVIEW' ELSE 'VERIFIED' END)::"OpportunityVerificationStatus",
 (CASE WHEN i%17=0 THEN 'ARCHIVED' WHEN i%9=0 THEN 'ROLLING' WHEN i%8=0 THEN 'OPENING_SOON' WHEN i%23=0 THEN 'CLOSED' ELSE 'OPEN' END)::"OpportunityAvailabilityStatus",
 i%9=0, CASE WHEN i%8=0 AND i%9<>0 THEN current_date+5 END,
 CASE WHEN i%9<>0 THEN current_date+(i%181)-10 END,
 current_date-(i%107),current_date+(i%47)-20,
 now()-((i*11)%365)*interval '1 day',now()-((i*17)%80+366)*interval '1 day',now(),
 'https://host.example.org/student/'||i,'https://host.example.org/apply/'||i,
 city,st,CASE WHEN st='ON' THEN 'Canada' WHEN st='QC' THEN 'Canada' ELSE 'USA' END,city||', '||st,
 (ARRAY['In person','Remote','Hybrid','In person',null,'In person'])[1+((i/7)%6)],
 (ARRAY['Paid',null,'Stipend','Unpaid','Free','Paid','Fee',null])[1+((i/17)%8)],
 'Summer 2027',(ARRAY[null,14,15,16,18,18,21])[1+((i/5)%7)],CASE WHEN i%11=0 THEN 19 END,
 (CASE i%6 WHEN 0 THEN '{HS_9,HS_10,HS_11,HS_12}' WHEN 1 THEN '{COLLEGE_1,COLLEGE_2,COLLEGE_3,COLLEGE_4}'
 WHEN 2 THEN '{HS_11,HS_12}' WHEN 3 THEN '{GRADUATE,MEDICAL,GAP_YEAR_POST_BACC}' ELSE '{}' END)::"GradeLevelCode"[],
 CASE WHEN i%19=0 THEN ARRAY['CPR'] ELSE '{}'::text[] END,
 CASE WHEN i%3=0 THEN 'Requires an interest in public health' END,
 CASE WHEN i%4=0 THEN 'Local' END, CASE WHEN i%2=1 THEN 'Weekdays during summer' END,'Submit a resume and availability to the host.'
FROM (
 SELECT i,(ARRAY['INTERNSHIP','RESEARCH','VOLUNTEERING','EVENT','MENTORSHIP','SHADOWING','PROGRAM'])[1+i%7] kind,
 (ARRAY['Neuroscience','Pediatrics','Emergency medicine','Oncology','Nursing','Health equity','Computational biology','Psychiatry','Medical imaging','Cardiology',null])[1+(i/11)%11] specialty,
 (ARRAY['Austin','Houston','New York','Chicago','Boston','Toronto','Montréal','Dallas','Seattle','Atlanta','Fresno','Los Angeles',null])[1+(i/13)%13] city,
 (ARRAY['TX','TX','NY','IL','MA','ON','QC','TX','WA','GA','CA','CA',null])[1+(i/13)%13] st
 FROM generate_series(1,:n) i
) d;

INSERT INTO "User"(id,"clerkUserId",email,"updatedAt")
SELECT 'user-'||i,'clerk-lab-'||i,'lab-'||i||'@example.invalid',now() FROM generate_series(1,100) i;
INSERT INTO "StudentProfile"(id,"userId","gradeYear","ageYears",city,state,country,"remotePreference","paidOnlyPreference","maximumTravelMiles","interestedSpecialties","opportunityTypes","updatedAt")
SELECT 'profile-'||i,'user-'||i,(ARRAY['HS_9','HS_12','COLLEGE_2','GRADUATE','GAP_YEAR_POST_BACC','COLLEGE_1','HS_11','MEDICAL',null])[1+(i-1)%9],
 (ARRAY[14,18,20,23,22,19,17,24,null])[1+(i-1)%9],CASE WHEN i%9=4 THEN 'Toronto' WHEN i%9<>0 THEN 'Austin' END,
 CASE WHEN i%9=4 THEN 'ON' WHEN i%9<>0 THEN 'TX' END,CASE WHEN i%9=4 THEN 'Canada' WHEN i%9<>0 THEN 'USA' END,
 CASE WHEN i%9=6 THEN 'Remote' END,i%9=7,CASE WHEN i%9=8 THEN 10 END,'{Neuroscience,Cardiology}','{RESEARCH,INTERNSHIP}',now() FROM generate_series(1,100) i;
INSERT INTO "Resume"(id,"studentProfileId","fileName","updatedAt") SELECT 'resume-'||i,'profile-'||i,'lab.pdf',now() FROM generate_series(2,100,5) i;
INSERT INTO "SavedOpportunity"(id,"studentProfileId","opportunityId","dismissedAt","updatedAt")
SELECT 'save-'||i,'profile-'||(1+i%100),'lab-'||i,CASE WHEN i%7=0 THEN now() END,now() FROM generate_series(1,:n/4) i;
INSERT INTO "Application"(id,"studentProfileId","opportunityId","updatedAt")
SELECT 'app-'||i,'profile-'||(1+i%100),'lab-'||i,now() FROM generate_series(1,:n/10) i;
