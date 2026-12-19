import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import PublicOpportunitiesError from "@/app/(marketing)/opportunities/error";
import OpportunityNotFound from "@/app/(marketing)/opportunities/not-found";

describe("public opportunity directory error state", () => {
  it("offers the directory inside the existing marketing landmark for a missing listing", () => {
    const markup = renderToStaticMarkup(
      <main id="main-content">
        <OpportunityNotFound />
      </main>,
    );

    expect(markup.match(/<main\b/g)).toHaveLength(1);
    expect(markup).not.toContain("fp-wordmark");
    expect(markup).toMatch(/<h1[^>]*>Opportunity not found<\/h1>/);
    expect(markup).toMatch(
      /<a[^>]*href="\/opportunities"[^>]*>.*Browse opportunities<\/a>/,
    );
    expect(markup).toContain('href="/contact#general-support"');
  });

  it("shows a useful visitor message without exposing a database error", () => {
    const markup = renderToStaticMarkup(
      <PublicOpportunitiesError
        error={new Error("Prisma P2021: public.Opportunity does not exist")}
        reset={() => undefined}
      />,
    );

    expect(markup).toContain("Opportunities are temporarily unavailable.");
    expect(markup).toContain("Please check back shortly.");
    expect(markup).toContain('href="/contact#general-support"');
    expect(markup).toContain('href="/"');
    expect(markup).not.toMatch(/Prisma|P2021|public\.Opportunity/);
  });
});
