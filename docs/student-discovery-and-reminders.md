# Student discovery and reminders

## What determines a suggestion

The student dashboard offers optional, temporary grade and category choices before onboarding. These appear in the URL, do not update the student profile, and never authorize applications. The full profile adds preferences for excluding listed fees or requiring an explicit free label. Unpaid work, tuition, awards and compensation are distinct. Unknown costs can appear when hiding known fees.

Directory publication and verification rules apply before ranking. Saved, dismissed and applied listings are excluded for a profile. Known age, grade, certification, deadline and geographic conflicts remove candidates. Unknown criteria require host review. A strong match is guidance only.

The deterministic base score uses specialty (30), type (20), location (15), format (15), schedule (10) and skill text (10). Additional evidence includes strong eligibility (15), same state for in-person or hybrid programs (12), similarity to saves (10), study or career topic overlap (9), season and graduation class mentions (6 each), similar applications and cost transparency for free or compensated programs (5 each), experience terms (4), clicks, upcoming deadlines and recent verification (3 each). A recent impression without a click costs 5 points. Displayed scores are bounded to 0–100. Deadline, publication and ID break ties. One result per organization appears before repeats, up to six total. No embedding or text-generation calls run for this ranking.

The nine dashboard filters use explicit listing values. Closing soon covers 14 days, newly added covers seven days, and near you means same state, without distance estimation. A signed-in student can save, dismiss or change profile preferences.

## Operations

Apply the discover and watch schema migrations before running the new application. In Settings, students manage topics, channels, deadline lead times, time zone, quiet hours, and can unsubscribe from all reminder emails. Transaction receipts remain separate. Discovery alerts and reminder email require opt-in. The existing scheduled student workflow creates inbox entries and Monday plans. It respects dismissal and unique reminder keys, limits new-match alerts to one per local date and checks the last 24 hours before mailing a single digest or summary. Timed reminders use daily windows. A scheduled run cannot guarantee delivery at an exact hour.

Saved watches compare status, dates and cost with a versioned baseline. Existing saves initialize quietly on the first run. Unavailable or unverified private records stay outside the saved watch query. Reopening requires an observed transition to active availability or the existing opening-day status check. A clock crossing alone cannot change an opening-soon program to open. Changes between two runs may be missed.

Campaign delivery stays disabled unless STUDENT_REMINDER_EMAIL_ENABLED and the existing EMAIL_NOTIFICATIONS_ENABLED are both explicitly true. Leave both disabled outside a separately approved environment. Use mocked delivery or an isolated test provider with designated test accounts only. AuditLog records STUDENT_REMINDER_RUN_COMPLETED totals and STUDENT_EMAIL_SENT, STUDENT_EMAIL_SKIPPED or STUDENT_EMAIL_FAILED outcomes. Counts measure provider acceptance, not inbox delivery or opens. Failed claims are released for retry within the existing 48-hour pending window. The authenticated unsubscribe action only updates the caller’s profile.

## Reproduction

Run the Vitest suites discovery-recommendations, recommendation-dismissal, student-reminder, saved-opportunity-actions and notification-preference-validation. These use synthetic profiles and mocked mail. No live student activity or campaign delivery is needed. Before release, test the authenticated dashboard on desktop and phone, select each filter and verify the back button, preview a weekly digest, opt out, and confirm the next isolated run skips email.
