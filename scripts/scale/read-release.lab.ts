import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { prisma } from "@/lib/db/prisma";
import {
  getPublicOpportunity,
  getPublicOpportunityPage,
} from "@/lib/public/opportunities";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
test("all audited release fields, projected cards, search and links survive a guarded import", async () => {
  const name = process.env.LAB_BATCH;
  expect(name).toMatch(/^[a-z0-9-]+$/);
  expect(process.env.DATABASE_URL).toBe(
    "postgresql://fp_lab@localhost:58417/fp_scale_101?host=" +
      process.cwd() +
      "/.scale/sock",
  );
  expect(
    await prisma.$queryRaw`select inet_server_addr() is null as local,current_user as role, current_database() as db,current_setting('data_directory') as dir`,
  ).toEqual([
    {
      local: true,
      role: "fp_lab",
      db: "fp_scale_101",
      dir: process.cwd() + "/.scale/pg",
    },
  ]);
  const pack = JSON.parse(readFileSync(process.env.LAB_FILE!, "utf-8"));
  const ids: string[] = pack.rows.map((x: { id: string }) => x.id);
  const where = { ...studentDirectoryOpportunityWhere(), id: { in: ids } };
  const hits = await prisma.opportunity.findMany({ where, take: 100 });
  expect(hits).toHaveLength(ids.length);
  const directory = await getPublicOpportunityPage();
  expect(directory.totalCount).toBeGreaterThanOrEqual(ids.length);
  for (const row of pack.rows) {
    const saved = JSON.parse(JSON.stringify(hits.find((o) => o.id === row.id)));
    expect(saved).toMatchObject(row);
    const details = await getPublicOpportunity(row.id);
    expect(details?.officialApplicationUrl).toBe(row.officialApplicationUrl);
    expect(details?.officialSourceUrl).toBe(row.officialSourceUrl);
    expect(details?.applicationInstructions).toBe(row.applicationInstructions);
    const choice = pack.choiceEvidence?.[row.id];
    if (choice) {
      expect(details?.applicationInstructions).toContain(choice.label);
      expect(details?.officialApplicationUrl).toBe(choice.portal);
    }
    expect(details?.organization.name).toBe(
      pack.hosts.find((h: { id: string }) => h.id === row.organizationId).name,
    );
  }
  const search = await getPublicOpportunityPage({ q: process.env.LAB_TERM });
  expect(search.opportunities.some((x) => ids.includes(x.id))).toBe(true);
  expect(
    await prisma.discoverRevision.count({
      where: { opportunityId: { in: ids }, kind: "addition" },
    }),
  ).toBe(ids.length);
  await prisma.$disconnect();
});
