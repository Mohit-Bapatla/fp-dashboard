import { siteConfig } from "@/lib/site-config";
export const dynamic = "force-static";
export function GET() {
  const base = siteConfig.url;
  return new Response(
    `# Future Physicians

> Future Physicians helps students explore healthcare careers, find programs and prepare applications. FP Discover is the opportunity directory and student planning experience.

Public listings include research, internships, volunteering, mentorship and shadowing. Availability changes. Check the host’s official requirements and deadline. A listing does not imply a partnership, eligibility or placement.

## Student resources

- [FP Discover](${base}/opportunities): Search current listings by location, education, availability and other requirements.
- [Explore collections](${base}/explore): Compare opportunities by interest and location.
- [Student guides](${base}/resources): Practical preparation and application guidance.
- [For students](${base}/students): How to use the platform.
- [Programs](${base}/programs): Healthcare experiences and pathways.
- [Chapters](${base}/chapters): Ask about joining or starting a school group.
- [Events](${base}/events): Announcements and recordings.

## Organization

- [About](${base}/about): Mission and organization.
- [Impact](${base}/impact): Reported outcomes and their context.
- [Program partners](${base}/partners): How institutions can participate.
- [Support](${base}/support): Funding and ways to help.
- [Sponsors](${base}/sponsors): Discuss support for student programs.
- [Questions](${base}/faq): Common student and partner questions.
- [Contact](${base}/contact): Help and corrections.

## Optional

- [Recent opportunities](${base}/feed.xml): RSS feed.
- [Public sitemap](${base}/sitemap.xml): Canonical pages.
- [Privacy](${base}/privacy): Data practices.
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
