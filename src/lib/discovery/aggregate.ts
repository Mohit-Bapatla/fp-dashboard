import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { GradeLevelCode } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";
import { collections, rankCollections, type Collection } from "./registry";
import { directoryFromSql, visibleSql } from "@/lib/public/directory-sql";

type Bucket = {
  mask: string | null;
  n: number;
  hosts: number[] | null;
  deadline: Date | null;
};

// One bit per editorial collection. Only registry constants are compiled,
// never visitor input. Each listing contributes to one membership bucket.
function membership({ query: q }: Collection) {
  const checks: Prisma.Sql[] = [];
  if (q.grade) {
    const levels = Object.values(GradeLevelCode).filter(
      (g) => g === q.grade || g.startsWith(q.grade + "_"),
    );
    checks.push(
      Prisma.sql`o."acceptedGradeLevels" && ARRAY[${Prisma.join(levels)}]::"GradeLevelCode"[]`,
    );
  }
  if (q.type) checks.push(Prisma.sql`o.type=${q.type}::"OpportunityType"`);
  if (q.mode) checks.push(Prisma.sql`o."remoteType"=${q.mode}`);
  if (q.pay) checks.push(Prisma.sql`o."paidStatus"=${q.pay}`);
  if (q.location)
    checks.push(
      Prisma.sql`o.country IN ('USA','United States') AND o."remoteType" IN ('In person','Hybrid') AND o.state IN (${q.location.code},${q.location.name})`,
    );
  return checks.length ? Prisma.join(checks, " AND ") : Prisma.sql`TRUE`;
}
export function fromBuckets(rows: Bucket[], pool = collections) {
  const hosts = rows.find((b) => b.hosts)?.hosts;
  if (!hosts || hosts.length !== pool.length)
    throw Error("Invalid host totals");
  const overlaps = pool.map(() => pool.map(() => 0));
  let nextDeadline: Date | null = null;
  for (const row of rows) {
    if (!row.mask) continue;
    if (row.mask.length !== pool.length)
      throw Error("Registry and membership mismatch");
    if (row.deadline && (!nextDeadline || row.deadline < nextDeadline))
      nextDeadline = row.deadline;
    const indices: number[] = [];
    for (let i = 0; i < row.mask.length; i++)
      if (row.mask[i] === "1") indices.push(i);
    for (const i of indices) for (const j of indices) overlaps[i][j] += row.n;
  }
  return { value: rankCollections(pool, hosts, overlaps).active, nextDeadline };
}

export async function collectionSnapshot(now: Date) {
  const pool = collections;
  const flags = pool.map(
    (p) => Prisma.sql`CASE WHEN ${membership(p)} THEN '1' ELSE '0' END`,
  );
  const totals = pool.map(
    (_, i) =>
      Prisma.sql`count(*) FILTER (WHERE get_bit(combined,${i}::int)=1)::int`,
  );
  // Host unions handle an institution with multiple dissimilar postings.
  // Only grouped counts and the next expiry leave PostgreSQL.
  const rows = await prisma.$queryRaw<Bucket[]>(Prisma.sql`
 WITH listing AS MATERIALIZED (
   SELECT o."organizationId" AS host, o.deadline, (${Prisma.join(flags, " || ")})::varbit AS mask
   ${directoryFromSql} WHERE ${visibleSql(now)}
 ), hosts AS (
   SELECT bit_or(mask) AS combined FROM listing GROUP BY host
 )
 SELECT mask::text, count(*)::int AS n, NULL::int[] AS hosts, min(deadline) AS deadline
 FROM listing GROUP BY mask
 UNION ALL
 SELECT NULL::text,0,ARRAY[${Prisma.join(totals)}],NULL::timestamp FROM hosts
 `);
  return fromBuckets(rows);
}
