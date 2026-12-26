// For use on the a704fac baseline checkout only. Replays the original readers
// and ranking operations without rendering, authentication or external calls.
import assert from "node:assert/strict";
import { prisma } from "@/lib/db/prisma";
import { discoverSelect, toListing } from "@/components/campus/listing";
import { getOpportunityMatchScore } from "@/lib/matching/match-score";
import { evaluateOpportunityEligibility } from "@/lib/matching/opportunity-eligibility";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";
import {
  studentDirectoryOpportunityWhere,
  savedDirectoryOpportunityWhere,
} from "@/lib/opportunities/student-visibility";
import * as publicApi from "@/lib/public/opportunities";
import { directorySelect } from "@/lib/student/opportunity-directory";
import { benchmarkMatch } from "./match-lab";

benchmarkMatch("before", ({ profile }) => {
  const legacy = (
    publicApi as unknown as {
      getPublicOpportunitiesForEligibility?: () => Promise<
        publicApi.PublicOpportunity[]
      >;
    }
  ).getPublicOpportunitiesForEligibility;
  assert.ok(legacy, "This workload requires a704fac.");
  const savedWhere = { studentProfileId: profile.id, dismissedAt: null };
  return {
    async recommendations() {
      const items = await getRecommendedOpportunities(profile.id);
      return { items, count: items.length };
    },
    async publicEligible() {
      const now = new Date();
      const items = (await legacy()).filter(
        (opportunity) =>
          evaluateOpportunityEligibility({ student: profile, opportunity, now })
            .category === "STRONG_MATCH",
      );
      return { items: items.slice(0, 12), count: items.length };
    },
    async bestFit() {
      const now = new Date();
      const where = studentDirectoryOpportunityWhere(now);
      const [publishedCount, resume, saved] = await Promise.all([
        prisma.opportunity.count({ where }),
        prisma.resume.findFirst({
          where: { studentProfileId: profile.id },
          orderBy: { updatedAt: "desc" },
          select: { extractedSkills: true },
        }),
        prisma.savedOpportunity.findMany({
          where: {
            ...savedWhere,
            opportunity: savedDirectoryOpportunityWhere(),
          },
          select: { opportunityId: true },
        }),
      ]);
      const candidates = await prisma.opportunity.findMany({
        where,
        orderBy: [
          { publishedAt: "desc" },
          { createdAt: "desc" },
          { id: "asc" },
        ],
        select: directorySelect,
      });
      const ids = new Set(saved.map((item) => item.opportunityId));
      const rank = { STRONG_MATCH: 0, POSSIBLE_MATCH: 1, NOT_ELIGIBLE: 2 };
      const items = candidates
        .map((opportunity) => ({
          opportunity,
          vectorSimilarity: 0,
          relevance: 0,
          match: getOpportunityMatchScore({ opportunity, profile, resume }),
          eligibility: evaluateOpportunityEligibility({
            opportunity,
            student: profile,
            now,
          }),
          saved: ids.has(opportunity.id),
        }))
        .sort(
          (a, b) =>
            rank[a.eligibility.category] - rank[b.eligibility.category] ||
            b.match.score - a.match.score,
        );
      return { items: items.slice(0, 12), count: publishedCount };
    },
    async swipe() {
      const now = new Date();
      const [records, saved] = await Promise.all([
        prisma.opportunity.findMany({
          where: studentDirectoryOpportunityWhere(now),
          orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
          select: discoverSelect,
        }),
        prisma.savedOpportunity.findMany({
          where: savedWhere,
          select: { opportunityId: true },
        }),
      ]);
      const visible = new Set(records.map((item) => item.id));
      const initial = saved
        .map((record) => record.opportunityId)
        .filter((id) => visible.has(id));
      const items = records.map((record) => toListing(record, profile, now));
      return {
        items,
        count: items.length,
        payload: {
          rows: items,
          initial,
          initialQuery: "",
          asOf: now.getTime(),
        },
      };
    },
    async saved() {
      const items = await prisma.savedOpportunity.findMany({
        where: { ...savedWhere, opportunity: savedDirectoryOpportunityWhere() },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          followReopening: true,
          opportunity: {
            select: {
              ...directorySelect,
              status: true,
              verificationStatus: true,
              lastVerifiedAt: true,
            },
          },
        },
      });
      return { items, count: items.length };
    },
  };
}).finally(() => prisma.$disconnect());
