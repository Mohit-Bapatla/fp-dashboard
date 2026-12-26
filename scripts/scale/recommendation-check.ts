// The reference module lives only inside .scale on this isolated checkout.
// See docs/matching-algorithm.md for the exact git export and launch command.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { prisma } from "@/lib/db/prisma";
import {
  getRecommendedOpportunities,
  recommendationSections,
  type Section,
} from "@/lib/matching/recommendations";
import { requireMatchLab } from "./match-lab";
import {
  paidLabels,
  remoteLabels,
  simple,
} from "@/lib/matching/recommendation-candidates";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

async function main() {
  const { size } = await requireMatchLab();
  const file = resolve(".scale/discovery-original.ts");
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    "92f7b73d6d0595d9a9b82d7e8d8c1434ea44f36bc1353f06d036dafb8aad6726",
    "Expected the committed 6df0a8e reference module",
  );
  const original = (await import(file))
    .getRecommendedOpportunities as typeof getRecommendedOpportunities;
  const now = new Date();
  let returned = 0,
    common = 0,
    cases = 0;
  for (let i = 1; i <= 9; i++) {
    global.gc?.();
    const id = "profile-" + i;
    const previous = await original(id, { now });
    const current = await getRecommendedOpportunities(id, { now });
    const earlier = new Set(previous.map((row) => row.opportunity.id));
    const overlap = current.filter((row) =>
      earlier.has(row.opportunity.id),
    ).length;
    common += overlap;
    returned += current.length;
    console.log(
      JSON.stringify({
        size,
        profile: i,
        overlap,
        previousRanks: previous.map((row) => row.rank),
        currentRanks: current.map((row) => row.rank),
      }),
    );
    for (const section of Object.keys(recommendationSections) as Section[]) {
      const results =
        section === "all"
          ? current
          : await getRecommendedOpportunities(id, { section, now });
      const ids = results.map((row) => row.opportunity.id);
      assert.equal(new Set(ids).size, results.length);
      assert.ok(results.length <= 6);
      assert.equal(
        await prisma.opportunity.count({
          where: {
            ...studentDirectoryOpportunityWhere(now),
            id: { in: ids },
            savedByStudents: { none: { studentProfileId: id } },
            applications: { none: { studentProfileId: id } },
          },
        }),
        ids.length,
      );
      for (const { eligibility, opportunity } of results) {
        assert.notEqual(eligibility.category, "NOT_ELIGIBLE");
        if (i === 7 || section === "paid")
          assert.ok(paidLabels.includes(simple(opportunity.paidStatus)));
        if (section === "free")
          assert.equal(simple(opportunity.paidStatus), "free");
        if (section === "remote")
          assert.ok(remoteLabels.includes(simple(opportunity.remoteType)));
        if (section === "closing")
          assert.ok(
            opportunity.deadline &&
              +opportunity.deadline <= +now + 14 * 86400000,
          );
        if (section === "new")
          assert.ok(
            opportunity.publishedAt &&
              +opportunity.publishedAt >= +now - 7 * 86400000 &&
              +opportunity.publishedAt <= +now,
          );
        if (section === "opening")
          assert.equal(opportunity.availabilityStatus, "OPENING_SOON");
      }
      cases++;
    }
  }
  const quick = await getRecommendedOpportunities(null, {
    quick: { topic: "RESEARCH", grade: "HS_12" },
    now,
  });
  assert.ok(
    quick.length > 0 &&
      quick.every(
        (row) =>
          row.opportunity.type === "RESEARCH" &&
          row.eligibility.category === "POSSIBLE_MATCH",
      ),
  );
  console.log(
    JSON.stringify({ size, common, returned, cases, quick: quick.length }),
  );
}
main().finally(() => prisma.$disconnect());
