# Matching and eligibility

## Requirements and private evidence

Each directory query first checks public, published and verified status, an eligible availability state, the inclusive deadline, and a verified, non-placeholder host. Saved records have a separate read rule, so a student can keep a closed listing. Profile-dependent decisions stay on the server. Students never receive another account’s profile, actions or ranking signals. No profile or personalized result enters a public cache.

For visible records, `eligibility-sql.ts` mirrors the TypeScript evaluator. A known conflict can block a match. Unknown requirements or profile details can prevent a strong match. A strong match needs both confirmed age and grade, no other concerns or unknowns and no blocker. A profile interest alone does not confirm eligibility. The existing possible-match filter includes records with insufficient information. Cards label this explicitly when no structured requirement is confirmed. A nationwide location rule uses the student’s country. GPA, residency, work authorization, parent permission, prior experience, schedule and host-reported unknowns are flagged for review when applicable. The host decides eligibility.

## Recommendations

Each request reads the current profile, most recent resume, up to 48 recent saves, 48 recent applications and 75 recent recommendation events. SQL excludes **all** applications, saves and dismissals for the account, even those older than the signal windows. Paid-only, free-only and avoid-fee settings are applied before retrieval. An unpaid listing is never classified as free. Optional section filters can further narrow the candidates. A regular remote preference is a ranking signal. The remote section and explicit remote-only entries require a published remote, online or virtual format.

The database combines up to 64 recent, 32 upcoming-deadline and 64 focused records. The focused query uses type, specialty and format or travel signals where available. A short specialty prefix is indexed to avoid overly large entries. The query also checks the complete specialty. Structured fit, location, pay and recency guide the focused selection. Changing unrelated profile fields never requires rebuilding a cross-student result table.

The application rechecks visibility, prior actions and eligibility, then scores only that bounded set. It uses specialty, category, location, format, availability, extracted resume skills, major or career interests, experience, graduation year, seasons, recent saves and application history, engagement and verification recency. Existing compatible embedding vectors can add up to eight points. Dashboard ranking uses no external model request. Very high scores display at 100. The first six results favor different hosts, with deadline, published date and ID as tie-breakers. Ranking within a shortlist can give different suggestions than scoring the entire catalog. The comparison script below measures this separately from eligibility accuracy.

A city or state is insufficient to determine a travel radius. With a maximum travel preference we favor remote or same-city options and ask students to confirm distances. We never present an unverified distance as an established match. No protected or sensitive demographics, name, email, school prestige or original resume file are used for ranking. Partner-facing applicant summaries remain review aids with the existing human decision disclaimer.

## Directory and saved listings

The student directory counts all filtered records and requests 12 cards with their own save flags. Best fit orders by eligibility, the deterministic score and any text relevance before it applies a limit. Relevance uses the directory’s lexical ranking. A stored profile or latest resume vector can refine a fixed window of four consecutive pages for either sort. Fixed boundaries and IDs break ties consistently when the catalog is unchanged. Queries never trigger a paid embedding request. Explicit best-fit sorting can still evaluate many rows inside PostgreSQL. The application receives up to 48 IDs and scores, then loads only the selected 12 listings. Card explanations always use the TypeScript evaluator.

Related opportunities use compatible stored vectors from up to 24 recent records in the same specialty, 24 in the same type and 12 across all types. A stable sort returns up to three positive similarities. This shortlist can miss older related records. Saved listings use a separate count of active saves and reopening alerts, followed by 20 cards at a time. Both reads require the same student and saved-listing visibility.

## Isolated checks

Start in a clean checkout with generated Prisma client. Use the socket-only `scripts/scale/lab.sh` setup. Disconnect AI, Clerk, email and hosted database credentials. The lab creates a fresh database for each size and runs the integrated migration history before seeding.

```bash
source scripts/scale/lab.sh
lab_start 100000
lab_guard
node --conditions=react-server --import tsx scripts/scale/eligibility-check.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/directory-check.ts
git show 6df0a8e23a20d24c4121c5e06cd8e1a702d06f11:src/lib/matching/recommendations.ts > .scale/discovery-original.ts
lab_guard
node --conditions=react-server --import tsx --expose-gc scripts/scale/recommendation-check.ts
lab_stop
```

Use a fresh local lab after any migration changes. The comparison verifies the reference module hash before loading it. The reference reader intentionally loads the synthetic catalog, so run it serially, with sufficient memory. Only the lab scripts use this reader. To undo the specialty index, first revert the readers and then apply `scripts/scale/revert-specialty.sql` in a guarded transaction. The index is additive and contains no user data.
