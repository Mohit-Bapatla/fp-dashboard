import assert from "node:assert/strict";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { prepareDiscover, discoverDetail } from "@/lib/student/discover-page";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { requireMatchLab } from "./match-lab";

async function main() {
  const { size, profile } = await requireMatchLab();
  const now = new Date();
  const where = studentDirectoryOpportunityWhere(now);
  const total = await prisma.opportunity.count({ where });
  const timeline = [];
  for (const sort of ["newest", "deadline", "recently-verified"]) {
    const orderBy: Prisma.OpportunityOrderByWithRelationInput[] =
      sort === "newest"
        ? [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }]
        : [
            sort === "deadline"
              ? { deadline: { sort: "asc", nulls: "last" } }
              : { lastVerifiedAt: { sort: "desc", nulls: "last" } },
            { publishedAt: "desc" },
            { id: "asc" },
          ];
    const first = await prepareDiscover(
      profile,
      new URLSearchParams({ sort }),
      now,
    );
    const firstPage = await first.page();
    assert.equal(firstPage.total, total);
    assert.equal(firstPage.offset, 0);
    assert.equal(firstPage.rows.length, 16);
    assert(!JSON.stringify(firstPage).includes("private-profile"));
    assert.equal(await first.next("unexpected"), null);
    // Check deep boundaries against an independent ORM reference. The 1K lab
    // also traverses every visible listing, including null sort keys.
    for (const offset of size === 1000
      ? [0]
      : [0, Math.floor(total / 2), total - 35]) {
      const expected = await prisma.opportunity.findMany({
        where,
        orderBy,
        skip: offset,
        take: size === 1000 ? total : 48,
        select: { id: true },
      });
      const request = new URLSearchParams({ sort, card: expected[0].id });
      const deck = await prepareDiscover(profile, request, now);
      const page = await deck.page();
      assert.equal(page.offset, offset);
      let cards = page.rows;
      let next = page.next;
      const times = [];
      while (next && cards.length < expected.length) {
        const started = performance.now();
        const response = await deck.next(next.cursor);
        times.push(performance.now() - started);
        assert(response && response.rows.length <= 16);
        assert.equal(response.rows[0].id, next.id);
        cards = cards.concat(response.rows);
        next = response.next;
      }
      assert.deepEqual(
        cards.map((row) => row.id),
        expected.map((row) => row.id),
      );
      if (offset + cards.length === total) assert(!next);
      assert(
        cards.every(
          (row) =>
            !row.description &&
            !("external" in row) &&
            !("requirements" in row) &&
            !("instructions" in row),
        ),
      );
      timeline.push({
        sort,
        offset,
        size,
        checked: cards.length,
        maxMs: Math.round(Math.max(...times)),
      });
    }
  }
  const absent = await prisma.opportunity.findFirstOrThrow({
    where: { status: "ARCHIVED" },
    select: { id: true },
  });
  assert.equal(await discoverDetail(profile, absent.id, now), null);
  const stale = await (
    await prepareDiscover(
      profile,
      new URLSearchParams({ card: absent.id }),
      now,
    )
  ).page();
  assert.equal(stale.offset, 0);
  assert(!stale.rows.some((row) => row.id === absent.id));
  const complete = await (
    await prepareDiscover(
      profile,
      new URLSearchParams({ reviewed: "all" }),
      now,
    )
  ).page();
  assert.equal(complete.offset, total);
  assert.equal(complete.rows.length, 0);
  for (const query of [
    "type=RESEARCH&remoteType=Remote",
    "sort=deadline&q=research",
    "eligibility=STRONG_MATCH",
  ]) {
    const deck = await prepareDiscover(
      profile,
      new URLSearchParams(query),
      now,
    );
    const page = await deck.page();
    assert.equal(page.total, await deck.count());
    assert(page.rows.length > 0 && page.rows.length <= 16);
    const ids = page.rows.map((row) => row.id);
    const saved = await prisma.savedOpportunity.findMany({
      where: {
        studentProfileId: profile.id,
        dismissedAt: null,
        opportunityId: { in: ids },
      },
      select: { opportunityId: true },
      take: 16,
    });
    assert.deepEqual(
      new Set(page.saved),
      new Set(saved.map((row) => row.opportunityId)),
    );
    for (const row of page.rows) {
      const detail = await discoverDetail(profile, row.id, now);
      assert(detail);
      assert.equal(detail.id, row.id);
      assert.equal(detail.accepting, row.accepting);
      if (query.includes("eligibility"))
        assert.equal(detail.eligibility, "STRONG_MATCH");
      if (query.includes("remoteType")) assert.equal(row.remoteType, "Remote");
    }
  }
  console.log(JSON.stringify({ size, total, timeline }));
}
main().finally(() => prisma.$disconnect());
