import "server-only";

import { randomUUID } from "node:crypto";
import type { EmbeddingEntityType } from "@/generated/prisma/enums";
import {
  createEmbeddingForText,
  type EmbeddingResult,
} from "@/lib/ai/embeddings";
import { hasOpenAiApiKey } from "@/lib/ai/openai";
import { prisma } from "@/lib/db/prisma";
import {
  type Candidate,
  coverageSql,
  embeddingTypes,
  pendingSql,
  refreshLimit,
  leaseSql,
  activeLeaseSql,
  writeEmbeddingSql,
  leaseKey,
  leaseAction,
} from "./embedding-query";

export type EmbeddingRefreshScope = "all" | EmbeddingEntityType;
export type EmbeddingRefreshResult = {
  scope: EmbeddingRefreshScope;
  created: number;
  updated: number;
  skipped: number;
  missing: number;
  stale: number;
  failed: number;
  busy: boolean;
  unavailable: boolean;
  more: boolean;
};

type Coverage = {
  total: number;
  missing: number;
  stale: number;
  upToDate: number;
  noContent: number;
};
export async function getEmbeddingCoverage() {
  const [counts] = await prisma.$queryRaw<Coverage[]>(coverageSql);
  return counts;
}

// Reuse the existing expiring action key, not a transaction or pool
// connection held open while waiting for the optional provider. One lease
// spans all scopes so an "all" run cannot overlap an opportunity-only run.
async function acquire() {
  const id = randomUUID();
  const [lease] = await prisma.$queryRaw<{ id: string }[]>(leaseSql(id));
  return lease?.id;
}

type Ready = {
  candidate: Candidate;
  vector: Extract<EmbeddingResult, { available: true }>;
};
async function commitBatch(
  lease: string,
  actorId: string,
  result: EmbeddingRefreshResult,
  ready: Ready[],
) {
  return prisma.$transaction(async (tx) => {
    const [valid] = await tx.$queryRaw<{ id: string }[]>(
      activeLeaseSql(lease, actorId),
    );
    if (!valid) throw new Error("Embedding refresh lease expired.");
    for (const { candidate, vector } of ready) {
      const written = await tx.$executeRaw(
        writeEmbeddingSql(candidate, vector),
      );
      if (!written) {
        result.skipped++;
        result.more = true;
      } else if (candidate.previous === null) result.created++;
      else result.updated++;
    }
    await tx.auditLog.create({
      data: {
        action: "EMBEDDINGS_REFRESHED",
        actorId,
        entityType: "EmbeddingRecord",
        metadata: { result, scope: result.scope },
      },
    });
    return result;
  });
}

export async function refreshEmbeddings(
  scope: EmbeddingRefreshScope,
  actorId: string,
) {
  const result: EmbeddingRefreshResult = {
    scope,
    created: 0,
    updated: 0,
    skipped: 0,
    missing: 0,
    stale: 0,
    failed: 0,
    busy: false,
    unavailable: false,
    more: false,
  };
  const lease = await acquire();
  if (!lease) return { ...result, busy: true };
  try {
    if (!hasOpenAiApiKey()) {
      result.unavailable = true;
      return await commitBatch(lease, actorId, result, []);
    }
    const types = scope === "all" ? embeddingTypes : [scope];
    const cap = Math.floor(refreshLimit / types.length);
    const candidates: Candidate[] = [];
    for (const type of types) {
      const batch = await prisma.$queryRaw<Candidate[]>(
        pendingSql(type, cap + 1),
      );
      if (batch.length > cap) result.more = true;
      candidates.push(...batch.slice(0, cap));
    }
    const ready: Ready[] = [];
    const until = Date.now() + 12_000;
    for (const candidate of candidates) {
      const remaining = until - Date.now();
      if (remaining < 500) {
        result.more = true;
        break;
      }
      if (candidate.previous) result.stale++;
      else result.missing++;
      const vector = await createEmbeddingForText(
        candidate.content,
        Math.min(remaining, 4_000),
      );
      if (!vector.available) {
        result.failed++;
        result.unavailable = vector.reason === "missing-api-key";
        result.more = true;
        // One explicit action must not multiply billable failures.
        break;
      }
      ready.push({ candidate, vector });
    }
    return await commitBatch(lease, actorId, result, ready);
  } finally {
    // A previous worker can never release a replacement lease.
    await prisma.actionRateLimit.deleteMany({
      where: { id: lease, key: leaseKey, action: leaseAction },
    });
  }
}
