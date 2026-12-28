import "server-only";
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { guides, minListings } from "./guides";
import { publicCatalogCache } from "./catalog-cache";
import { directoryFromSql, visibleSql } from "./directory-sql";

// Keep the reader predicates in sync with guideWhere. A database-backed
// equivalence test checks every slug, even when a guide is below the cutoff.
const highSchool = Prisma.sql`o."acceptedGradeLevels" && ARRAY['HS_9','HS_10','HS_11','HS_12']::"GradeLevelCode"[]`;
const criteria: Record<string, Prisma.Sql> = {
  "high-school-medical-internships": Prisma.sql`o.type='INTERNSHIP' AND ${highSchool}`,
  "paid-high-school-research": Prisma.sql`o.type='RESEARCH' AND o."paidStatus" IN ('Paid','Stipend') AND ${highSchool}`,
  "summer-hospital-internships": Prisma.sql`o.type='INTERNSHIP' AND (o.title ILIKE '%summer%' OR o."scheduleRequirements" ILIKE '%summer%')
    AND (org.name ILIKE '%hospital%' OR org.name ILIKE '%medical center%' OR org.name ILIKE '%health system%')`,
  "physician-shadowing": Prisma.sql`o.type='SHADOWING'`,
  "remote-health-research": Prisma.sql`o.type='RESEARCH' AND o."remoteType"='Remote'`,
  "healthcare-scholarships": Prisma.sql`o."paidStatus"='Scholarship'`,
  "undergraduate-medical-research": Prisma.sql`o.type='RESEARCH' AND o."acceptedGradeLevels" && ARRAY['COLLEGE_1','COLLEGE_2','COLLEGE_3','COLLEGE_4']::"GradeLevelCode"[]`,
  texas: Prisma.sql`o.state IN ('TX','Texas') AND o.country IN ('USA','United States')`,
  houston: Prisma.sql`o.city ILIKE 'Houston' AND o.state IN ('TX','Texas')`,
};
export async function readGuideCounts(now: Date) {
  const counts = guides.map(({ slug }) => {
    if (!Object.hasOwn(criteria, slug))
      throw new Error("Missing guide predicate");
    return Prisma.sql`(count(*) FILTER (WHERE ${criteria[slug]}))::int`;
  });
  const [snapshot] = await prisma.$queryRaw<
    { counts: number[]; nextDeadline: Date | null }[]
  >`
   SELECT ARRAY[${Prisma.join(counts)}] AS counts, min(o.deadline) AS "nextDeadline"
   ${directoryFromSql} WHERE ${visibleSql(now)}`;
  if (snapshot?.counts.length !== guides.length)
    throw new Error("Incomplete guide counts");
  return {
    value: guides.map((guide, i) => ({ ...guide, count: snapshot.counts[i] })),
    nextDeadline: snapshot.nextDeadline,
  };
}
const counts = publicCatalogCache(readGuideCounts);
export const liveGuides = cache(async () =>
  (await counts()).filter((g) => g.count >= minListings),
);
