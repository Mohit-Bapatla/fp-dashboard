import { expect, test } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { inventory } from "@/lib/discovery";
import { evaluate } from "@/lib/discovery/registry";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";

test("collection counts, overlap and related links match the reference for the entire fixture", async () => {
  const db = process.env.PGDATABASE;
  expect(db).toMatch(/^fp_scale_(1000|10000|25000|50000|100000|250000)$/);
  expect(process.env.DATABASE_URL).toBe(
    "postgresql://fp_lab@localhost:58417/" +
      db +
      "?host=" +
      process.cwd() +
      "/.scale/sock",
  );
  expect(
    await prisma.$queryRaw`select current_user as role,current_database() as db,current_setting('data_directory') as path,inet_server_addr() is null as local`,
  ).toEqual([
    { role: "fp_lab", db, path: process.cwd() + "/.scale/pg", local: true },
  ]);
  const reference = async () =>
    evaluate(
      await prisma.opportunity.findMany({
        where: studentDirectoryOpportunityWhere(),
        select: {
          id: true,
          organizationId: true,
          type: true,
          state: true,
          country: true,
          remoteType: true,
          paidStatus: true,
          acceptedGradeLevels: true,
        },
      }),
    ).active;
  const baseline = await inventory();
  expect(baseline).toEqual(await reference());
  const [initial] = await prisma.publicCatalogRevision.findMany({ take: 1 });
  await expect(
    prisma.$transaction(async (tx) => {
      await tx.opportunity.update({
        where: { id: "lab-12" },
        data: { state: "MA" },
      });
      expect(
        (await tx.publicCatalogRevision.findUniqueOrThrow({ where: { id: 1 } }))
          .revision,
      ).toBe(initial.revision + BigInt(1));
      throw new Error("rollback test");
    }),
  ).rejects.toThrow("rollback test");
  expect(
    await prisma.publicCatalogRevision.findUnique({ where: { id: 1 } }),
  ).toEqual(initial);
  if (db === "fp_scale_1000") {
    const old = await prisma.partnerOrganization.findUniqueOrThrow({
      where: { id: "host-2" },
    });
    try {
      await prisma.partnerOrganization.update({
        where: { id: old.id },
        data: { verificationStatus: "SUSPENDED" },
      });
      const changed = await inventory();
      expect(changed).toEqual(await reference());
      expect(changed).not.toEqual(baseline);
    } finally {
      await prisma.partnerOrganization.update({
        where: { id: old.id },
        data: {
          verificationStatus: old.verificationStatus,
          updatedAt: old.updatedAt,
        },
      });
    }
    expect(await inventory()).toEqual(baseline);
  }
  await prisma.$disconnect();
});
