import "server-only";
import { Prisma, type OpportunityType } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import {
  directoryFromSql,
  directoryOrderSql,
  visibleSql,
} from "@/lib/public/directory-sql";
import { cosineSimilarity, parseEmbedding } from "./vector-similarity";

type Subject = { id: string; type: OpportunityType; specialty: string | null };

// Intersect with the available, compatible vectors BEFORE taking a sample.
// Keep one lane for unexpected matches outside this subject's type/specialty.
export async function getSimilarOpportunities(
  subject: Subject,
  now = new Date(),
) {
  const source = await prisma.embeddingRecord.findUnique({
    where: {
      entityType_entityId: { entityType: "OPPORTUNITY", entityId: subject.id },
    },
    select: { embedding: true, model: true, dimensions: true },
  });
  const vector = parseEmbedding(source?.embedding);
  if (!source || !vector.length || source.dimensions !== vector.length)
    return [];

  const { model } = source;
  function lane(condition: Prisma.Sql, limit: number) {
    return Prisma.sql`(SELECT o.id ${directoryFromSql}
      JOIN "EmbeddingRecord" e ON e."entityType"='OPPORTUNITY' AND e."entityId"=o.id
      WHERE ${visibleSql(now)} AND o.id<>${subject.id}
        AND e.model=${model} AND e.dimensions=${vector.length} AND ${condition}
      ORDER BY ${directoryOrderSql("newest")} LIMIT ${limit})`;
  }
  const lanes = [
    lane(Prisma.sql`o.type=${subject.type}::"OpportunityType"`, 24),
    lane(Prisma.sql`TRUE`, 12),
  ];
  if (subject.specialty?.trim()) {
    const specialty = subject.specialty.trim().toLowerCase();
    lanes.push(
      lane(
        Prisma.sql`o.specialty IS NOT NULL
      AND left(lower(btrim(o.specialty)),64)=left(${specialty},64)
      AND lower(btrim(o.specialty))=${specialty}`,
        24,
      ),
    );
  }
  const candidates = await prisma.$queryRaw<{ id: string }[]>(
    Prisma.join(lanes, " UNION "),
  );
  if (!candidates.length) return [];
  const ids = candidates.map((row) => row.id);
  const [listings, records] = await Promise.all([
    prisma.opportunity.findMany({
      where: { ...studentDirectoryOpportunityWhere(now), id: { in: ids } },
      take: ids.length,
      select: {
        id: true,
        organization: { select: { name: true } },
        specialty: true,
        title: true,
        type: true,
      },
    }),
    prisma.embeddingRecord.findMany({
      where: {
        entityType: "OPPORTUNITY",
        entityId: { in: ids },
        model: source.model,
        dimensions: vector.length,
      },
      select: { embedding: true, entityId: true },
      take: ids.length,
    }),
  ]);
  const scores = new Map(
    records.map((record) => [
      record.entityId,
      cosineSimilarity(vector, parseEmbedding(record.embedding)),
    ]),
  );
  return listings
    .map((listing) => ({ ...listing, similarity: scores.get(listing.id) ?? 0 }))
    .filter((item) => item.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id))
    .slice(0, 3);
}
