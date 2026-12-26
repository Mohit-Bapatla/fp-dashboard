# Program dates in the directory

An application cutoff is an instant. A program end date is an inclusive UTC calendar date in the current schema. A public program leaves browsing, search, recommendations and new application prompts at the earlier boundary. No estimated registration deadline is stored. Saved history and owner-only private records keep their original access policy. Public aggregates expire at the next UTC date change, at the next cutoff, on revision change or after 60 seconds, whichever comes first.

The directory reader and database test cover an event without a deadline, removal from counts, filters, new submissions and continued saved access. Run the socket-only directory lab and the visibility, cache, RSS and sitemap tests after changing either predicate.

The three public order indexes include the ending date to preserve the option of index-only pagination. In a 100,000-row local trial this added 1,900,544 bytes to the synthetic indexes in total. At offset 5,988 the direct date guard used 23,807 buffer hits for newest-first. Including the date used 17,209 in both trials. Deadline ordering went from 22,309 to 10,803. Timings varied with host pressure and the covered plan did not win every trial. A separate index of ended IDs required an additional lookup whose cost depends on historical volume. Very deep numbered pages can still be expensive. Ordinary first pages remain bounded.

## Deployment and recovery

Rehearse with `bash scripts/scale/rehearse-end.sh` on the pre-existing isolated lab. For an already upgraded reader schema the full reader reversal is tested with `bash scripts/scale/rehearse-schema.sh 1000`. The forward migration builds replacements before removing any old index. It checks column order, predicates, operator classes, ordering, validity, collation and unicity. A conflicting definition or lock timeout aborts the transaction. Confirm the staging connection and exact schema version. Budget temporary space for both index sets and perform the change in a quiet window.

The reverse script `scripts/scale/revert-directory-program-end.sql` restores the original three definitions and retains the date data. It is only for a verified, upgraded staging schema in a single transaction. Reverse before removing the directory search migration. The application can continue filtering by date with the original indexes.
