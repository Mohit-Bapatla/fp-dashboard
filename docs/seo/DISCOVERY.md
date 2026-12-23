# Opportunity collections and student field guides

## December 23, 2026 audit

The public catalog projection contained 1,215 production and 1,210 staging listings. On each snapshot 64 collections qualified, comprising 41 US locations and 23 subjects. The proposed research stipend page shared 176 of 218 listings with stipends, or 80.73%, so it was consolidated. These counts measure available inventory, not search demand or indexation. No numerical search volume or rank estimate was used.

The search language reflects real eligibility and application questions addressed by [Texas Health junior volunteering](https://www.texashealth.org/Volunteer/Junior-Volunteer), [Houston Methodist internships](https://www.houstonmethodist.org/academic-institute/education/research/summer-internship-program/), [AAMC shadowing](https://students-residents.aamc.org/aspiring-docs-fact-sheets-get-experience/shadowing-doctor) and [MIT undergraduate research](https://urop.mit.edu/students/resources/approaching-faculty/). Related searches are editorial hypotheses. Both FTC article URLs appeared in official search results but returned 403 to automated HTTP checks. Check manually before publishing.

## Operating procedure

- Review src/lib/discovery/LANDING_PAGE_REGISTRY.json. Each title represents the primary intent. The context supplies its introduction and description. Related searches stay internal. Check each host question and guide association before approving new candidates.
- Use the existing student directory guard for inventory and again for examples. Exact accepted grades, compensation, type and remote format govern matching. US locations require a matching state, country and in-person or hybrid format. There is no inferred age, free participation or international eligibility.
- Run evaluate in registry.ts to inspect active and suppressed pages. Require five distinct listings and three hosts. At 80% intersection over union the earlier entry wins. Entries below threshold return 404 and leave the sitemap and hub. Database failures propagate to sitemap handling. Classification reads eight fields in 2,000-row batches per request. Profile before expanding to much larger inventories.
- Each collection provides up to 12 current examples ordered by deadline. Its full-directory link opens the existing unfiltered search. Article examples are limited to three. The 16 articles use reviewed editorial material with source links and practical exercises. Keep drafts or review items in the queue in guides.ts. Confirm first public release and set published to that ISO date, then change reviewed only after another content review. Add new slugs to a group on the resources hub and link from relevant guides. No clinical review is claimed.
- Run the discovery unit tests, then check rendered source, sitemap membership and the destination links on isolated preview. Remove a candidate to withdraw its page without touching any listing or account record.

## Internal links requiring approval

The two hubs cross-link and their articles, related collections and opportunities use ordinary public links. Existing visual navigation remains unchanged. For a visible entry point from the original site, approve one “Explore by interest and location” link to /explore in the current directory introduction. Leave that change out until approved.
