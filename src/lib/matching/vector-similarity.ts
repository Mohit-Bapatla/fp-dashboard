import "server-only";

import { prisma } from "@/lib/db/prisma";

export function parseEmbedding(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.every(
    (item) => typeof item === "number" && Number.isFinite(item),
  )
    ? (value as number[])
    : [];
}

export function cosineSimilarity(first: number[], second: number[]) {
  if (first.length === 0 || first.length !== second.length) {
    return 0;
  }

  let dot = 0;
  let firstMagnitude = 0;
  let secondMagnitude = 0;

  for (let index = 0; index < first.length; index += 1) {
    dot += first[index] * second[index];
    firstMagnitude += first[index] * first[index];
    secondMagnitude += second[index] * second[index];
  }

  if (firstMagnitude === 0 || secondMagnitude === 0) {
    return 0;
  }

  return dot / (Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude));
}

export function similarityToBoost(similarity: number, maxBoost: number) {
  if (similarity <= 0) {
    return 0;
  }

  return Math.round(Math.min(maxBoost, similarity * maxBoost));
}

export async function getEmbeddingVectorForEntity({
  entityId,
  entityType,
}: {
  entityId: string;
  entityType:
    "OPPORTUNITY" | "STUDENT_PROFILE" | "RESUME" | "PARTNER_ORGANIZATION";
}) {
  const record = await prisma.embeddingRecord.findUnique({
    where: {
      entityType_entityId: {
        entityId,
        entityType,
      },
    },
    select: {
      embedding: true,
    },
  });

  return record ? parseEmbedding(record.embedding) : [];
}

export async function storedSimilarities(
  studentProfileId: string | null,
  resumeId: string | undefined,
  ids: string[],
) {
  const result = new Map<string, number>();
  if (!studentProfileId || !ids.length) return result;
  const vectors = await prisma.embeddingRecord.findMany({
    where: {
      OR: [
        { entityType: "STUDENT_PROFILE", entityId: studentProfileId },
        ...(resumeId
          ? [{ entityType: "RESUME" as const, entityId: resumeId }]
          : []),
      ],
    },
    take: 2,
    select: {
      entityType: true,
      embedding: true,
      model: true,
      dimensions: true,
    },
  });
  const valid = vectors.filter(
    (row) =>
      row.dimensions > 0 &&
      row.dimensions === parseEmbedding(row.embedding).length,
  );
  const source =
    valid.find((row) => row.entityType === "RESUME") ??
    valid.find((row) => row.entityType === "STUDENT_PROFILE");
  const vector = parseEmbedding(source?.embedding);
  if (!vector.length || !source) return result;
  const opportunities = await prisma.embeddingRecord.findMany({
    where: {
      entityType: "OPPORTUNITY",
      entityId: { in: ids },
      model: source.model,
      dimensions: vector.length,
    },
    take: ids.length,
    select: { entityId: true, embedding: true },
  });
  for (const row of opportunities)
    result.set(
      row.entityId,
      cosineSimilarity(vector, parseEmbedding(row.embedding)),
    );
  return result;
}
