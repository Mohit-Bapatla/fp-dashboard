# Greenhouse revenue tracker

The Support page displays **$17,360.68 as of December 14, 2026**, the last public cumulative revenue figure in the existing website at commit `722e278`. It is a historical figure. No newer reconciled revenue statement was available to the implementation team, and the underlying sponsor statement has not been independently audited here.

The $50,000 goal runs through August 31, 2027 in America/Chicago. The display shows 34.7% funded and $32,639.32 remaining. At the end of the period, the page identifies the expired goal and the dated shortfall or achievement. An administrator must explicitly approve a new target.

## Accounting source and refresh

An authorized finance lead should use the **all-time Statement of Activity, Total revenue** for the FP organization through the selected close date. Keep statement files, financial details and sign-off records private. Include settled organizational income once. Do not add individual grant, donation or sponsorship subtotals already included. Reconcile repayments and transfers between FP accounts, suborganizations and fiscal sponsors. Exclude unreceived pledges, pending applications, pass-through funds, in-kind support and partner-paid intern wages. Do not substitute cash on hand, net income or expenses.

The [HCB public API](https://hcb.hackclub.com/docs/api/v3) exposes a [total raised field](https://github.com/hackclub/hcb/blob/adf6be23938ceb326a63ba08cc185ac87074f217/app/api/api/entities/organization.rb) that [includes fronted receipts](https://github.com/hackclub/hcb/blob/adf6be23938ceb326a63ba08cc185ac87074f217/app/models/event.rb). The [statement calculation](https://github.com/hackclub/hcb/blob/adf6be23938ceb326a63ba08cc185ac87074f217/app/models/event/statement_of_activity.rb) separately excludes intra-organization transfers. The two totals can legitimately differ. No automatic import runs on page visits, builds or background schedules.

For optional monthly reconciliation, run `./node_modules/.bin/tsx scripts/check-revenue.ts` once on a trusted operator workstation with the approved configuration. This makes one fixed anonymous organization request with a timeout, no redirects and no credential. It checks the identity and public status, compares integer cents, and prints only a comparison status. It never fetches transactions, prints response bodies, saves member data or changes the published amount. An unavailable response leaves the snapshot intact. A match does not replace financial sign-off.

## Updating the display

1. Obtain the approved close amount, verification date, target and deadline. Review at least monthly and after a correction. Keep the previous approved close in version control as the fallback before replacing any deployment override.
2. Update `approved` in `src/lib/revenue-config.ts` through a reviewed change, or have an authorized deployment administrator set the server-only variable `FP_VERIFIED_REVENUE` to a JSON object with exactly these four public fields. Never use the NEXT_PUBLIC prefix. Example using the existing close

   ```json
   {
     "totalCents": 1736068,
     "verifiedOn": "2026-12-14",
     "goalCents": 5000000,
     "deadline": "2027-08-31"
   }
   ```

3. Supply whole cents and actual calendar dates in YYYY-MM-DD form. Use the date the total was verified through, never a build or retrieval date. A reviewed correction may lower the total. A preexisting deployment override takes precedence if valid and at least as recent as the checked-in record. Remove superseded overrides. Bad JSON, unsafe numbers, negative revenue, impossible or future dates and closes after the deadline fall back to the checked-in record. Without any valid snapshot, the component shows an unavailable message and no progress indicator.
4. Preview the change first. Run `npm run test:unit -- tests/unit/revenue.test.tsx` and `npm run test:e2e -- tests/e2e/revenue.spec.ts` using the normal signed-out test environment. For a new campaign, update the approved target assertions and recheck milestone labels at 320px. Confirm the full figure, date and deadline in server HTML, accounting sign-off and both existing donation links. Release only with production authorization. To roll back, restore the prior reviewed configuration and redeploy or restore the previous deployment. No database migration is involved.

## Display and verification

The server derives the ratio from integer cents and multiplies it by 100 for percentage. Remaining cents are the nonnegative difference. Only the fill and numeric progress position are capped. The accessible value text carries the actual amount, percentage and goal status. A shortfall of one cent cannot display as 100%. Five evenly spaced checkpoints mark $10,000 increments on this campaign.

The dimensional rail has a high-contrast edge for reading progress on phones. A greenhouse-only treatment would make the amount difficult to judge. A checkpoint-only treatment would hide changes between milestones. The selected combination preserves the existing illustration, warms its center as the bar fills, and adds a check to each reached milestone. One short entrance animation updates decorative values only. The final amount remains in the accessibility tree and in server HTML. Reduced motion bypasses the animation. Hover, focus and tap reveal milestone amounts. Escape dismisses them.

Local checks on December 23, 2026 covered Chromium, Firefox and WebKit at 320, 360, 375, 390, 430, 768, 791, 1024, 1280, 1440 and 1920 pixels. All 33 combinations showed the correct amount and one reached checkpoint without horizontal overflow. Focus, Escape and button activation passed. The WebKit touch emulation and JavaScript-disabled checks passed. A focused Chromium axe check found no violations. Chromium motion sampling measured 1.27 seconds from zero to the final amount, monotone fill and one stable ticket rectangle. Desktop and mobile screenshots and the animation were inspected. These checks do not establish hardware Safari or human screen reader performance.
