-- Only seed the dedicated CI database, after migrations and before Playwright.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'fp_dashboard_ci'
     OR EXISTS (SELECT FROM "Opportunity")
     OR EXISTS (SELECT FROM "PartnerOrganization") THEN
    RAISE EXCEPTION 'Catalog fixture requires an empty fp_dashboard_ci database';
  END IF;
END
$$;

INSERT INTO "PartnerOrganization" (
  id, name, "updatedAt", "verificationStatus"
)
SELECT 'e2e-fixture-host-' || n, 'Synthetic Browser Test Host ' || n,
       now(), 'VERIFIED'
FROM generate_series(1, 8) AS n;

INSERT INTO "Opportunity" (
  id, "organizationId", title, description, type, status, "availabilityStatus",
  "verificationStatus", "updatedAt", "publishedAt", "officialSourceUrl",
  "officialApplicationUrl", location, city, state, country, "remoteType", deadline
)
SELECT 'e2e-fixture-listing-' || n, 'e2e-fixture-host-' || (1 + n % 8),
       'Synthetic Clinical Research ' || lpad(n::text, 2, '0'),
       'Synthetic listing used only by CI browser checks.',
       'RESEARCH', 'PUBLISHED', 'OPEN', 'VERIFIED', now(),
       now() - n * interval '1 minute',
       'https://example.invalid/test-source/' || n,
       'https://example.invalid/test-apply/' || n,
       'Austin, Texas', 'Austin', 'Texas', 'United States', 'IN_PERSON',
       now() + n * interval '1 day'
FROM generate_series(1, 40) AS n;

COMMIT;
