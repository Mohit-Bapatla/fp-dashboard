# Matching and eligibility

## Requirements and private evidence

Each directory query first checks public, published and verified status, an eligible availability state, the inclusive deadline, and a verified, non-placeholder host. Saved records have a separate read rule, so a student can keep a closed listing. Profile-dependent decisions stay on the server. Students never receive another account’s profile, actions or ranking signals. No profile or personalized result enters a public cache.

For visible records, `eligibility-sql.ts` mirrors the TypeScript evaluator. A known conflict can block a match. Unknown requirements or profile details can prevent a strong match. A strong match needs both confirmed age and grade, no other concerns or unknowns and no blocker. A profile interest alone does not confirm eligibility. The existing possible-match filter includes records with insufficient information. Cards label this explicitly when no structured requirement is confirmed. A nationwide location rule uses the student’s country. GPA, residency, work authorization, parent permission, prior experience, schedule and host-reported unknowns are flagged for review when applicable. The host decides eligibility.

## Recommendations

Each request reads the current profile, most recent resume, up to 48 recent saves, 48 recent applications and 75 recent recommendation events. SQL excludes **all** applications, saves and dismissals for the account, even those older than the signal windows. Paid-only, free-only and avoid-fee settings are applied before retrieval. An unpaid listing is never classified as free. Optional section filters can further narrow the candidates. A regular remote preference is a ranking signal. The remote section and explicit remote-only entries require a published remote, online or virtual format.

The database combines up to 64 recent, 32 upcoming-deadline and 64 focused records. The focused query uses type, specialty and format or travel signals where available. A short specialty prefix is indexed to avoid overly large entries. The query also checks the complete specialty. Structured fit, location, pay and recency guide the focused selection. Changing unrelated profile fields never requires rebuilding a cross-student result table.

The application rechecks visibility, prior actions and eligibility, then scores only that bounded set. It uses specialty, category, location, format, availability, extracted resume skills, major or career interests, experience, graduation year, seasons, recent saves and application history, engagement and verification recency. Existing compatible embedding vectors can add up to eight points. Dashboard ranking uses no external model request. Very high scores display at 100. The first six results favor different hosts, with deadline, published date and ID as tie-breakers. Ranking within a shortlist can give different suggestions than scoring the entire catalog. The comparison script below measures this separately from eligibility accuracy.

A city or state is insufficient to determine a travel radius. With a maximum travel preference we favor remote or same-city options and ask students to confirm distances. We never present an unverified distance as an established match. No protected or sensitive demographics, name, email, school prestige or original resume file are used for ranking. Partner-facing applicant summaries remain review aids with the existing human decision disclaimer.

## Isolated checks

Start in a clean checkout with generated Prisma client. Use the socket-only `scripts/scale/lab.sh` setup. Disconnect AI, Clerk, email and hosted database credentials. Run the latest directory SQL migrations on the lab after creating its synthetic fixture from the integrated Prisma schema. Check the target with `lab_guard` immediately before each migration.

```bash
source scripts/scale/lab.sh
lab_start 100000
lab_guard
psql -X -1 -v ON_ERROR_STOP=1 -f prisma/migrations/20261226051000_directory_search/migration.sql
lab_guard
psql -X -1 -v ON_ERROR_STOP=1 -f prisma/migrations/20261226052000_directory_specialty/migration.sql
lab_guard
node --conditions=react-server --import tsx scripts/scale/eligibility-check.ts
git show 6df0a8e23a20d24c4121c5e06cd8e1a702d06f11:src/lib/matching/recommendations.ts > .scale/discovery-original.ts
lab_guard
node --conditions=react-server --import tsx --expose-gc scripts/scale/recommendation-check.ts
lab_stop
```

Run once on a new lab. Omit the migrations on an already prepared database. The comparison verifies the reference module hash before loading it. The reference reader intentionally loads the synthetic catalog, so run it serially, with sufficient memory. Only the lab scripts use this reader. To undo the specialty index, first revert the readers and then apply `scripts/scale/revert-specialty.sql` in a guarded transaction. The index is additive and contains no user data.
