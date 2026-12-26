# Student workspace scale checks

Run these checks in an isolated synthetic PostgreSQL lab only. Use the lab and schema setup from [matching](matching.md), then run the named script with `node --conditions=react-server --import tsx scripts/scale/<name>.ts`. Each script verifies the lab connection and rolls back its fixtures. Keep reminder email disabled.

## Reminder evaluation

The student job pages 100 profiles in stable ID order, probes for history once per page and evaluates 128 source rows at a time per active student. The application, its saved opportunity and old watch snapshot travel together so a boundary cannot create duplicate opening or deadline messages. Scheduled meetings precede tasks. A single flag carries tomorrow's meeting status across a page boundary to suppress duplicate interview preparation alerts. The transaction verifies the account, logs candidates and advances unchanged snapshots together. It performs no outbound requests. Existing channel, release, timing, digest, claim and delivery checks live outside this transaction.

`reminder-check.ts` on the 1,000-listing lab originally compared all 626 resulting notification rows against the original in-memory rules for a synthetic account, including duplicate sources, 132 tasks on a single application, a cross-page interview, saved changes, opt-in discovery, an unrelated account and disabled channels. Adding two ended public programs reduced the fixture to 623 expected notifications. Both versions matched in full. A repeat created zero rows. The transaction rolled back. The workflow tests use mock delivery only. This test did not run a schedule, contact a provider or measure hosted throughput.

Processing the entire audience still takes time proportional to the number of participating students and events. A very large per-student history may reach the 30-second transaction timeout. Failures roll back that student's candidate and snapshot writes together. The next run uses the same deduplication keys.

## Workspace choices and tasks

Long lists use 20 visible entries and a stable ID as the final ordering key. The option picker requests one extra row to detect another page. A selected application or résumé outside the first page receives one separate owner-scoped lookup. The search action checks Clerk, database role, partner membership, onboarding and a stale-tab digest. Private searches use a server action and stay out of GET query strings. The generated key only detects a changed account.

The task page counts all owned tasks and the filtered subset in PostgreSQL before taking one page. Due dates are database calendar dates compared with the student's local day. Today and the next seven days remain distinct sections. Completed and skipped tasks sort last, with their most recently completed or updated task first. Final title ties follow database collation and then task ID so adjacent pages use an identical order. This can differ from the previous JavaScript locale ordering for equally ranked, differently cased or accented titles.

`student-workspace-check.ts` verifies owner isolation, a literal wildcard search, eight application and résumé choice pages, 24 combinations of task filters across 69 pages, tied settings, skipped work, daylight saving time, out-of-range page clamping and exact task position lookups. The synthetic transaction on the 1,000-listing lab rolled back. Unit tests additionally cover missing or stale sessions and conflicting account roles.

The dashboard and application workspace compute required-task progress and readiness over all tasks. They fetch at most one suggested task per application and five urgent dashboard tasks, with no task descriptions in either summary. All submission and task-edit workflows reuse the aggregate inside their write transactions. An ownership change aborts the write. New task links include a task query parameter so the server can locate the appropriate page. Legacy fragment links can recover missing pages after hydration.

The synthetic workspace check also compared 384 summaries, covering 64 applications, both submission decisions and the display, progress-only and stored snapshot modes. It checked each progress percentage, structured-plan flag, next task, explanation and target link against the existing TypeScript calculator. The dashboard's top five matched the complete open-task ranking. A separate negative check denied another user's application and a mismatched private listing.

## Shared comment threads

The student, partner, staff and administrator lists use the same comment component. Each record shows its newest eight visible comments in chronological order. Older and newer controls page by timestamp and ID within the current record, preserving the dashboard filters and any unsubmitted comment text. Every continuation rechecks the signed-in viewer, database role, assignment or application access and audience. A changed audience invalidates a stale tab. The renderer receives the displayed author label instead of the author's full account fields.

Each group of up to 20 authorized records is a single query with independent per-record limits. Visibility stays inside each limited query and is checked again when assembling the result. Staff application scope still requires a public, submitted application with a real host. The assignment checks fetch only the current viewer's membership. The optional thread property `historyViewer` enables controls for long conversations. No dashboard caller needs to supply that key.

The 1,000-listing transaction compared all ten synthetic thread pages across student, partner and internal visibility, including equal timestamps, a second short conversation, a same-ID record of a different type, deleted authors and bidirectional navigation. Unit tests additionally cover stale access and deleted assignments. These tests do not authenticate real users or post comments.

## Application tracker

The list returns up to 20 owner-scoped applications with exact status totals and filtered page counts. A single page can expose up to eight onboarding items, eight service-hour records and three interview requests per application. Each interview can show eight proposed times. Each section has independent navigation for longer histories. The service-hour badge reports the sum over all matching hours. The page retains only resolved filters, application IDs and current panel pages in action redirects.

The 1,000-listing transaction verified 19 application and panel pages, with tied submission, creation and update dates, separate active and withdrawn statuses, a failed foreign résumé relationship, unrelated feedback, a foreign hours record and an out-of-range section. It checked full service totals, access to later interview slots and the complete ordered ID sets. Direct server rendering with synthetic Clerk claims verified five student list and task scenarios. Three additional tests used mocked persistence and notification transports to verify response handling. Choosing a proposed interview now stores the selected start instant. A slot outside the owned request causes no update or send. The previous no-slot handling remains in place.

## Events and placement requests

Student events and placement requests use 20 records per page and exact account-wide counts. Event capacity includes registered and attended seats. Waitlisted events contribute to a student's registration total without occupying a seat. A missing completed profile has no registration lookup and sees an onboarding link for eligible events. Placement feedback is queried only for the viewer and the displayed request IDs. Actions preserve the current page.

Seven synthetic activity pages in the rollback fixture checked 42 published events, four drafts, 43 requests, ties, foreign attendance and feedback, incomplete onboarding and final-page clamping. The direct render suite also checks the event, registration and placement controls with synthetic profiles.
