# Student workspace scale checks

Run these checks in an isolated synthetic PostgreSQL lab only. Use the lab and schema setup from [matching](matching.md), then run the named script with `node --conditions=react-server --import tsx scripts/scale/<name>.ts`. Each script verifies the lab connection and rolls back its fixtures. Keep reminder email disabled.

## Reminder evaluation

The student job pages 100 profiles in stable ID order, probes for history once per page and evaluates 128 source rows at a time per active student. The application, its saved opportunity and old watch snapshot travel together so a boundary cannot create duplicate opening or deadline messages. Scheduled meetings precede tasks. A single flag carries tomorrow's meeting status across a page boundary to suppress duplicate interview preparation alerts. The transaction verifies the account, logs candidates and advances unchanged snapshots together. It performs no outbound requests. Existing channel, release, timing, digest, claim and delivery checks live outside this transaction.

`reminder-check.ts` on the 1,000-listing lab compared all 626 resulting notification rows against the original in-memory rules for a synthetic account, including duplicate sources, 132 tasks on a single application, a cross-page interview, saved changes, opt-in discovery, an unrelated account and disabled channels. A repeat created zero rows. The transaction rolled back. The workflow tests use mock delivery only. This test did not run a schedule, contact a provider or measure hosted throughput.

Processing the entire audience still takes time proportional to the number of participating students and events. A very large per-student history may reach the 30-second transaction timeout. Failures roll back that student's candidate and snapshot writes together. The next run uses the same deduplication keys.
