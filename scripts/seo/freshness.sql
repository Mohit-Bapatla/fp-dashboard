-- Operator report only. No updates, user records, private notes or contact fields.
WITH public_catalog AS (
SELECT o.id, o."availabilityStatus" AS availability, o.deadline, o."opensAt" AS opens,
o."nextVerificationAt" AS due, o."lastVerifiedAt" AS verified,
o."brokenLinkDetectedAt" IS NOT NULL AS broken,
count(*) OVER (PARTITION BY o."organizationId", lower(trim(o.title)),o."officialSourceUrl") AS matches
FROM public."Opportunity" o JOIN public."PartnerOrganization" p ON p.id=o."organizationId"
WHERE o."visibility"='PUBLIC_DIRECTORY' AND o.status='PUBLISHED'
AND o."verificationStatus"='VERIFIED' AND p."verificationStatus"='VERIFIED'
AND NOT p."isSystemPlaceholder" AND o."sourceType"='FP_CATALOG'
), review AS (
SELECT id, array_remove(ARRAY[
CASE WHEN broken THEN 'source check' END,
CASE WHEN deadline < timezone('UTC',now()) THEN 'past deadline - inspect next cycle' END,
CASE WHEN availability='OPENING_SOON' AND opens<=timezone('UTC',now()) THEN 'confirm opening' END,
CASE WHEN due<=timezone('UTC',now()) OR verified IS NULL OR verified<timezone('UTC',now())-interval '30 days' THEN 'reverify' END,
CASE WHEN matches>1 THEN 'possible duplicate' END
],NULL) AS reasons FROM public_catalog
)
SELECT id,reasons FROM review WHERE cardinality(reasons)>0 ORDER BY id;
