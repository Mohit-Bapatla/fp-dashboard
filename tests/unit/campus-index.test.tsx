import { describe, expect, it } from "vitest";
import { guides } from "@/lib/discovery/guides";
import { chapterFor, chapters } from "@/components/field-guide/shelf";
import { indexFilter } from "@/components/field-guide/search";

describe("Field guide index", () => {
  it("makes each published article reachable from one topic", () => {
    for (const guide of guides) {
      expect(chapterFor(guide.slug)).toBeDefined();
      expect(
        chapters.filter((c) => c.topics.includes(guide.slug)),
      ).toHaveLength(1);
    }
  });
  it("matches terms in either order and treats common punctuation and accents alike", () => {
    expect(
      indexFilter("  Resume\t RESEARCH ")("Prepare a research résumé"),
    ).toBe(true);
    expect(indexFilter("high school")("High-school volunteering")).toBe(true);
    expect(indexFilter("interview")("Compare summer programs")).toBe(false);
    expect(indexFilter("  ")("Anything")).toBe(true);
  });
});
