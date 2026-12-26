// No external model calls. Even the synthetic actor and vectors roll back.
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Prisma } from "@/generated/prisma/client";
import { getEmbeddingContentHash } from "@/lib/ai/embeddings";
import { prisma } from "@/lib/db/prisma";
import {
  buildOpportunityEmbeddingContent,
  buildPartnerEmbeddingContent,
  buildResumeEmbeddingContent,
  buildStudentProfileEmbeddingContent,
} from "@/lib/matching/embedding-content";
import {
  activeLeaseSql,
  coverageSql,
  embeddingSources,
  embeddingTypes,
  leaseSql,
  pendingSql,
  refreshLimit,
  writeEmbeddingSql,
  type Candidate,
} from "@/lib/matching/embedding-query";
import { getEmbeddingCoverage } from "@/lib/matching/embedding-refresh";
import { requireMatchLab } from "./match-lab";

async function main() {
  const { size } = await requireMatchLab();
  const started = performance.now();
  const initial = await getEmbeddingCoverage();
  const emptyMs = performance.now() - started;
  const actor = "lab-embedding-actor";
  assert.equal(await prisma.embeddingRecord.count(), 0);
  assert.equal(initial.upToDate + initial.stale, 0);
  assert.equal(initial.missing, initial.total);
  const expected = await Promise.all([
    prisma.opportunity.count({
      where: {
        visibility: "PUBLIC_DIRECTORY",
        organization: { isSystemPlaceholder: false },
      },
    }),
    prisma.partnerOrganization.count({ where: { isSystemPlaceholder: false } }),
    prisma.resume.count(),
    prisma.studentProfile.count(),
  ]);
  assert.equal(
    initial.total,
    expected.reduce((sum, n) => sum + n, 0),
  );
  const rollback = new Error("Roll back synthetic fixtures");
  let checked = 0;
  let filledMs: number | undefined;
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.user.create({
          data: {
            id: actor,
            clerkUserId: "lab-vector-actor",
            role: "STAFF",
            email: "vector-actor@example.invalid",
          },
        });
        assert.deepEqual(await tx.$queryRaw(leaseSql("first")), [
          { id: "first" },
        ]);
        assert.deepEqual(await tx.$queryRaw(leaseSql("second")), []);
        assert.deepEqual(
          await tx.$queryRaw(activeLeaseSql("first", "user-1")),
          [],
        );
        assert.deepEqual(await tx.$queryRaw(activeLeaseSql("first", actor)), [
          { id: "first" },
        ]);
        await tx.actionRateLimit.update({
          where: { id: "first" },
          data: { expiresAt: new Date(0) },
        });
        assert.deepEqual(await tx.$queryRaw(leaseSql("second")), [
          { id: "second" },
        ]);
        assert.deepEqual(
          await tx.$queryRaw(activeLeaseSql("first", actor)),
          [],
        );
        await tx.resume.update({
          where: { id: "resume-2" },
          data: {
            parsedSummary: "  Caring and clinical experience.\t\u00a0",
            extractedSkills: ["Labs, clinics", "CPR"],
            extractedExperience: ["Care\nTeams"],
          },
        });
        await tx.studentProfile.update({
          where: { id: "profile-1" },
          data: {
            careerGoals: "  Medical research\n",
            availability: ["After school", "weekends  "],
          },
        });
        for (const entityType of embeddingTypes) {
          const rows = await tx.$queryRaw<Candidate[]>(
            pendingSql(entityType, refreshLimit),
          );
          assert(rows.length > 0 && rows.length <= refreshLimit);
          for (const row of rows.slice(0, 3)) {
            const where = { id: row.entityId };
            const built =
              entityType === "OPPORTUNITY"
                ? buildOpportunityEmbeddingContent(
                    await tx.opportunity.findUniqueOrThrow({ where }),
                  )
                : entityType === "RESUME"
                  ? buildResumeEmbeddingContent(
                      await tx.resume.findUniqueOrThrow({ where }),
                    )
                  : entityType === "STUDENT_PROFILE"
                    ? buildStudentProfileEmbeddingContent(
                        await tx.studentProfile.findUniqueOrThrow({ where }),
                      )
                    : buildPartnerEmbeddingContent(
                        await tx.partnerOrganization.findUniqueOrThrow({
                          where,
                        }),
                      );
            assert.equal(row.content, built);
            const vector = {
              available: true as const,
              embedding: [1, 2],
              dimensions: 2,
              model: "synthetic",
              contentHash: getEmbeddingContentHash(built),
            };
            assert.equal(
              await tx.$executeRaw(
                writeEmbeddingSql(row, {
                  ...vector,
                  contentHash: "stale-source",
                }),
              ),
              0,
            );
            assert.equal(
              await tx.$executeRaw(writeEmbeddingSql(row, vector)),
              1,
            );
            assert.equal(
              await tx.$executeRaw(writeEmbeddingSql(row, vector)),
              0,
            );
            await tx.embeddingRecord.update({
              where: {
                entityType_entityId: { entityType, entityId: row.entityId },
              },
              data: { contentHash: "outdated" },
            });
            assert.equal(
              await tx.$executeRaw(
                writeEmbeddingSql({ ...row, previous: "outdated" }, vector),
              ),
              1,
            );
            checked++;
          }
          const pending = await tx.$queryRaw<Candidate[]>(
            pendingSql(entityType, refreshLimit),
          );
          assert(
            !pending.some((row) =>
              rows.slice(0, 3).some((prior) => prior.entityId === row.entityId),
            ),
          );
        }
        const [current] = await tx.$queryRaw<(typeof initial)[]>(coverageSql);
        assert.equal(current.upToDate, checked);
        assert.equal(current.stale, 0);
        if (process.argv.includes("--filled")) {
          const source = embeddingSources.OPPORTUNITY;
          await tx.$executeRaw(Prisma.sql`
       INSERT INTO "EmbeddingRecord" (id,"entityType","entityId",embedding,model,"contentHash",dimensions,"updatedAt")
       SELECT 'mock-'||x.id,'OPPORTUNITY',x.id,'[1,2]'::jsonb,'synthetic','stale',2,now()
       ${source.from} WHERE ${source.where}
       ON CONFLICT ("entityType","entityId") DO NOTHING`);
          const start = performance.now();
          const [filled] = await tx.$queryRaw<(typeof initial)[]>(coverageSql);
          filledMs = performance.now() - start;
          assert.equal(filled.stale, expected[0] - 3);
        }
        throw rollback;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  }
  assert.equal(await prisma.embeddingRecord.count(), 0);
  assert.equal(await prisma.user.findUnique({ where: { id: actor } }), null);
  assert.deepEqual(await getEmbeddingCoverage(), initial);
  console.log(JSON.stringify({ size, checked, emptyMs, filledMs, initial }));
}
main().finally(() => prisma.$disconnect());
