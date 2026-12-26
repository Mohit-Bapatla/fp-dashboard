# Matching and eligibility

## Requirements and private evidence

Each directory query first checks public, published and verified status, an eligible availability state, the inclusive deadline, and a verified, non-placeholder host. Saved records have a separate read rule, so a student can keep a closed listing. Profile-dependent decisions stay on the server. Students never receive another account’s profile, actions or ranking signals. No profile or personalized result enters a public cache.

For visible records, `eligibility-sql.ts` mirrors the TypeScript evaluator. A known conflict can block a match. Unknown requirements or profile details can prevent a strong match. A strong match needs both confirmed age and grade, no other concerns or unknowns and no blocker. A profile interest alone does not confirm eligibility. The existing possible-match filter includes records with insufficient information. Cards label this explicitly when no structured requirement is confirmed. A nationwide location rule uses the student’s country. GPA, residency, work authorization, parent permission, prior experience, schedule and host-reported unknowns are flagged for review when applicable. The host decides eligibility.

For a filter that depends only on eligibility, the server counts groups of identical public requirements. The public snapshot holds a maximum of 2,048 groups. It records age bounds, grade codes, certifications, geographic rules, a flag for unresolved requirements, the next deadline and a listing count per group. It expires on a catalog revision, the next deadline or one minute, whichever comes first. A student’s profile is evaluated against those groups only for that request. High-cardinality or oversized requirements cause a fallback to exact database filtering. Other filters and the card checks still use the full records. The first page in newest order can use 512 recent public IDs if a fresh visibility and eligibility check fills the page, with a full SQL fallback for rarer cohorts.

## Recommendations

One account-scoped SQL statement reads the current profile, most recent resume, up to 48 recent saves, 48 recent applications and 75 recent recommendation events. SQL excludes **all** applications, saves and dismissals for the account, even those older than the signal windows. Paid-only, free-only and avoid-fee settings are applied before retrieval. An unpaid listing is never classified as free. Optional section filters can further narrow the candidates. A regular remote preference is a ranking signal. The remote section and explicit remote-only entries require a published remote, online or virtual format.

The database combines up to 64 recent, 32 upcoming-deadline and 64 focused records. The focused query uses type, specialty and format or travel signals where available. A short specialty prefix is indexed to avoid overly large entries. The query also checks the complete specialty. Structured fit, location, pay and recency guide the focused selection. Changing unrelated profile fields never requires rebuilding a cross-student result table.

The application rechecks visibility, prior actions and eligibility, then scores only that bounded set. It uses specialty, category, location, format, availability, extracted resume skills, major or career interests, experience, graduation year, seasons, recent saves and application history, engagement and verification recency. Existing compatible embedding vectors can add up to eight points. Dashboard ranking uses no external model request. Very high scores display at 100. The first six results favor different hosts, with deadline, published date and ID as tie-breakers. Ranking within a shortlist can give different suggestions than scoring the entire catalog. The comparison script below measures this separately from eligibility accuracy.

A city or state is insufficient to determine a travel radius. With a maximum travel preference we favor remote or same-city options and ask students to confirm distances. We never present an unverified distance as an established match. No protected or sensitive demographics, name, email, school prestige or original resume file are used for ranking. Partner-facing applicant summaries remain review aids with the existing human decision disclaimer.

## Directory and saved listings

The student directory counts all filtered records and requests 12 cards with their own save flags. Best fit orders by eligibility, the deterministic score and any text relevance before it applies a limit. For an unfiltered first window, the server checks whether the highest possible eligibility category fills all 48 slots. It can then avoid ranking weaker candidates. When the full specialty vocabulary fits in the public filters, it also tests the intersection of specialty and type. Outside that intersection a candidate can earn at most 30 base points plus any available location, format, availability and resume points. Only a full set of 48 records scoring strictly above that bound can end the search early. A tie, truncated vocabulary or short result requires a broader query. If the highest eligibility category cannot fill a window, SQL computes the complete ranking across categories. Relevance uses the directory’s lexical ranking. A stored profile or latest resume vector can refine a fixed window of four consecutive pages for either sort. Fixed boundaries and IDs break ties consistently when the catalog is unchanged. Queries never trigger a paid embedding request. Explicit best-fit sorting can still evaluate many rows inside PostgreSQL. The application receives up to 48 IDs and scores, then loads only the selected 12 listings. Card explanations always use the TypeScript evaluator.

Related opportunities use compatible stored vectors from up to 24 recent records in the same specialty, 24 in the same type and 12 across all types. A stable sort returns up to three positive similarities. This shortlist can miss older related records. Saved listings use a separate count of active saves and reopening alerts, followed by 20 cards at a time. Both reads require the same student and saved-listing visibility.

## Discover

The signed-in first page returns 16 card summaries, bounded filter choices and a continuation. An authenticated, read-only endpoint checks the current Clerk session, matching database role, partner membership, profile completion and account continuity on each subsequent request. It sends private, no-store headers for successes and errors. Each candidate must still be public, verified and discoverable. Changing the timestamp or ID in a cursor only changes the order boundary. The server checks visibility and filters separately. Opening Details loads one visible public record, evaluates the current profile and sanitizes outbound destinations. The client never receives profile fields, full matching explanations or unselected detail records.

When five cards remain, the deck prefetches 16 more. It keeps up to 33 summaries and the last 12 undo decisions, with up to two cards rendered during an animation. A bookmark reload checks the referenced card against current filters and counts its position. Continuing through the deck uses the last delivered sort tuple, including an ID tie-breaker. No running count or growing list of skipped IDs accompanies those requests. This keeps paging stable for unchanged results. If listings are edited while a student is swiping, previously seen cards outside the active window may move across the cursor. Restart to see the complete updated order.

Save retries preserve the last intent per listing. The deck caps unresolved changes at eight so a disconnected device cannot build an unlimited write queue. Earlier saves survive skipping. Undo reverses a save only when the current turn added it. Delayed filter and detail responses are discarded after a change of account or query. Requests time out after 12 seconds and can be retried. A stale account requires a reload.

## Staff embedding maintenance

Coverage counts all sources in the existing maintenance scope, including public-directory records from non-placeholder hosts, student profiles, resumes and non-placeholder hosts. These counts have no effect on public access. The query returns one aggregate row. It compares source text hashes in PostgreSQL for records with existing vectors. With broad vector coverage this remains an expensive administrative operation. Empty profiles and resumes are counted separately and skipped during refresh.

After both staff checks, an explicit manual refresh can send up to eight nonempty, missing or changed text records to the configured provider. Selecting all scopes allows two records of each type. The provider timeout is at most four seconds per record with a 12-second budget for the batch. The first failure stops further attempts. Staff may continue in the same scope to skip work already stored. A record the provider repeatedly rejects can stall that scope until its content or provider status is corrected. A 60-second database lease prevents overlapping scopes without keeping a connection open during provider calls. The write transaction rechecks the lease, staff role, source visibility and source hash, guards against replacing a changed vector, and records the counts in the staff audit log. No refresh is scheduled.

The isolated maintenance check uses synthetic vectors inside a rolled-back transaction. It verifies hash equivalence against the application’s content builders, duplicate and stale writes, actor restrictions and coverage totals. It makes no provider requests. The optional `--filled` flag populates fake vectors across the opportunity maintenance scope inside that transaction.

## Isolated checks

Start in a clean checkout with generated Prisma client. Use the socket-only `scripts/scale/lab.sh` setup. Disconnect AI, Clerk, email and hosted database credentials. The lab creates a fresh database for each size and runs the integrated migration history before seeding.

```bash
source scripts/scale/lab.sh
lab_start 100000
lab_guard
node --conditions=react-server --import tsx scripts/scale/eligibility-check.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/directory-check.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/swipe-check.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/swipe-browser.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/embedding-check.ts --filled
git show 39725ea9eb2a8093337b61dfc2e44a7917764f00:src/lib/matching/recommendation-candidates.ts > .scale/bounded-candidates.ts
git show 39725ea9eb2a8093337b61dfc2e44a7917764f00:src/lib/matching/recommendations.ts | sed 's|@/lib/matching/recommendation-candidates|./bounded-candidates|;s|^async function getProfile(|export async function getProfile(|' > .scale/bounded-prev.ts
lab_guard
node --conditions=react-server --import tsx scripts/scale/matching-parity.ts
git show 6df0a8e23a20d24c4121c5e06cd8e1a702d06f11:src/lib/matching/recommendations.ts > .scale/discovery-original.ts
lab_guard
node --conditions=react-server --import tsx --expose-gc scripts/scale/recommendation-check.ts
lab_stop
```

Use a fresh local lab after any migration changes. Both comparisons verify reference module hashes before import. The 39725ea comparison requires identical account signals, rankings, reasons and exclusions across the nine profiles and nine sections. It separately checks exact counts and first pages against unbounded SQL. The earlier 6df0a8e reader intentionally loads the synthetic catalog, so run it serially, with sufficient memory. Only the lab scripts use this reader. To undo the specialty index, first revert the readers and then apply `scripts/scale/revert-specialty.sql` in a guarded transaction. The index is additive and contains no user data.

The isolated browser check requires local Playwright Chromium. It bundles the actual deck, CSS, images, fonts and gesture logic with framework component substitutes. Playwright intercepts the reserved test origin and feeds it only the synthetic database readers. Save responses are scripted. One card batch and one save fail intentionally to test retry. The phone scenario uses 4× CPU throttling and models 240 ms latency plus 1.6 Mbps on data responses only. Browser measurements run from an input event to the next animation frame after the card ID changes. This is a component response measurement. It excludes real Clerk, framework navigation, hosted deployment latency and full-page Web Vitals.
