import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { states } from "@/components/opportunities/location-options";
import { prisma } from "@/lib/db/prisma";
import { publicCatalogCache } from "./catalog-cache";
import {
  directoryFromSql,
  directoryLocationSql,
  visibleSql,
} from "./directory-sql";

const labels = Object.fromEntries(
  states.flatMap(([code, name]) => [
    [code, code],
    [name, code],
  ]),
);
const labelDictionary = JSON.stringify(labels);
const pageSize = 64;

export function parseMapQuery(params: URLSearchParams) {
  const region = params.get("region") ?? "";
  const term = (params.get("q") ?? "").trim();
  if (
    (region !== "" &&
      region !== "other" &&
      !states.some(([code]) => code === region)) ||
    term.length > 256 ||
    term.includes("\0") ||
    params.getAll("q").length > 1 ||
    params.getAll("region").length > 1
  )
    return null;
  return { region, term };
}

export type LocationChoices = {
  counts: Record<string, number>;
  locations: string[];
  total: number;
};

// Match locationGroup on distinct display labels. A state with no labels in
// the most popular 64 can still have locations and must remain selectable.
// Count the entire visible snapshot, while sending only one bounded choice
// list. Only the label and its popularity participate in the selection.
async function snapshot(now: Date, region: string, term: string) {
  const where = [
    ...(region ? [Prisma.sql`code = ${region}`] : []),
    ...(term ? [Prisma.sql`strpos(lower(label), lower(${term})) > 0`] : []),
  ];
  const [record] = await prisma.$queryRaw<
    (LocationChoices & { nextDeadline: Date | null })[]
  >`
    WITH labels AS (
      SELECT btrim(${directoryLocationSql}) AS label, count(*) AS n, min(o.deadline) AS deadline
      ${directoryFromSql} WHERE ${visibleSql(now)}
      GROUP BY 1
    ), areas AS MATERIALIZED (
      SELECT label, n, deadline,
        CASE WHEN strpos(label, '/') > 0 OR strpos(label, ',') = 0 THEN 'other'
        ELSE coalesce(
          ${labelDictionary}::jsonb ->> ltrim(split_part(
            regexp_replace(label, ',[[:space:]]*(USA|US|United States|United States of America)$', '', 'i'), ',', -1
          )), 'other')
        END AS code
      FROM labels WHERE char_length(label) BETWEEN 1 AND 256
    ), choices AS MATERIALIZED (
      SELECT label, n FROM areas
      ${where.length ? Prisma.sql`WHERE ${Prisma.join(where, " AND ")}` : Prisma.empty}
    )
    SELECT coalesce((SELECT jsonb_object_agg(code, size) FROM
      (SELECT code, count(*) AS size FROM areas GROUP BY code) grouped), '{}'::jsonb) AS counts,
      (SELECT min(deadline) FROM areas) AS "nextDeadline",
      (SELECT count(*)::int FROM choices) AS total,
      ARRAY(SELECT label FROM choices
        ORDER BY ${term ? Prisma.sql`(lower(label) = lower(${term})) DESC,` : Prisma.empty}
        n DESC, label LIMIT ${pageSize}) AS locations`;
  const { nextDeadline, ...value } = record;
  return { nextDeadline, value };
}

// Only the initial, anonymous map is shared. Search terms never become cache keys.
const firstPage = publicCatalogCache((now) => snapshot(now, "", ""));

export async function getMapLocations({
  region,
  term,
}: {
  region: string;
  term: string;
}) {
  if (!region && !term) return firstPage();
  return (await snapshot(new Date(), region, term)).value;
}
