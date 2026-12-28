import "server-only";

import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { publicCatalogCache } from "@/lib/public/catalog-cache";
import {
  directoryFromSql,
  directoryLocationSql,
  visibleSql,
} from "./directory-sql";

const fields = {
  location: Prisma.sql`o.location`,
  specialty: Prisma.sql`o.specialty`,
  remoteType: Prisma.sql`o."remoteType"`,
  paidStatus: Prisma.sql`o."paidStatus"`,
};

export type DirectoryFacet = keyof typeof fields;
export type PublicOpportunityFilterOptions = {
  locations: string[];
  paidStatuses: string[];
  remoteTypes: string[];
  specialties: string[];
  searchable?: DirectoryFacet[];
};

const initialLimit = 64;
const suggestionLimit = 24;

export function isDirectoryFacet(field: string): field is DirectoryFacet {
  return Object.hasOwn(fields, field);
}

function optionsSql(column: Prisma.Sql) {
  return Prisma.sql`ARRAY(
    SELECT btrim(${column}) FROM groups o
    WHERE char_length(btrim(${column})) BETWEEN 1 AND 256
    GROUP BY 1 ORDER BY sum(o.n) DESC, 1
    LIMIT ${initialLimit + 1}
  )`;
}

type Snapshot = Omit<PublicOpportunityFilterOptions, "searchable"> & {
  totalCount: number;
  boundedSpecialties: boolean;
  nextDeadline: Date | null;
};

// Same as-of time, visibility rule and snapshot for all options and the exact
// unfiltered count. The grouped relation never leaves PostgreSQL. No cache
// inputs depend on a student, search term, permission or browser preference.
const directorySnapshot = cache(
  publicCatalogCache(async (now: Date) => {
    const [snapshot] = await prisma.$queryRaw<Snapshot[]>`
    WITH groups AS MATERIALIZED (
      SELECT ${directoryLocationSql} AS location, o.specialty, o."paidStatus", o."remoteType",
        count(*) AS n, min(o.deadline) AS deadline
      ${directoryFromSql} WHERE ${visibleSql(now)}
      GROUP BY 1, 2, 3, 4
    )
    SELECT coalesce(sum(n), 0)::int AS "totalCount", min(deadline) AS "nextDeadline",
      bool_and(specialty IS NULL OR char_length(btrim(specialty))<=256) AS "boundedSpecialties",
      ${optionsSql(fields.location)} AS locations,
      ${optionsSql(fields.specialty)} AS specialties,
      ${optionsSql(fields.paidStatus)} AS "paidStatuses",
      ${optionsSql(fields.remoteType)} AS "remoteTypes"
    FROM groups`;
    const searchable: DirectoryFacet[] = [];
    function limit(field: DirectoryFacet, values: string[]) {
      if (values.length > initialLimit) searchable.push(field);
      return values.slice(0, initialLimit).sort((a, b) => a.localeCompare(b));
    }
    const options: PublicOpportunityFilterOptions = {
      locations: limit("location", snapshot.locations),
      specialties: limit("specialty", snapshot.specialties),
      paidStatuses: limit("paidStatus", snapshot.paidStatuses),
      remoteTypes: limit("remoteType", snapshot.remoteTypes),
      searchable,
    };
    return {
      value: {
        options,
        totalCount: snapshot.totalCount,
        completeSpecialties:
          snapshot.boundedSpecialties && !searchable.includes("specialty")
            ? options.specialties
            : null,
      },
      nextDeadline: snapshot.nextDeadline,
    };
  }),
);

export async function getPublicOpportunityFilterOptions() {
  return (await directorySnapshot()).options;
}

// A shortlist or truncated label set cannot prove a complete fit ranking.
export async function getCompleteSpecialties() {
  return (await directorySnapshot()).completeSpecialties;
}

export async function getPublicDirectoryCount() {
  return (await directorySnapshot()).totalCount;
}

// High-cardinality options remain reachable without hydrating thousands of
// hidden <option> elements. Validate the field against a closed identifier
// list, and search for a literal substring rather than a wildcard pattern.
export async function publicFacetSuggestions(
  field: DirectoryFacet,
  term: string,
) {
  const needle = term.trim();
  if (
    !isDirectoryFacet(field) ||
    !needle ||
    needle.length > 256 ||
    needle.includes("\0")
  )
    return [];
  const column = field === "location" ? directoryLocationSql : fields[field];
  const rows = await prisma.$queryRaw<{ value: string }[]>`
    SELECT btrim(${column}) AS value ${directoryFromSql}
    WHERE ${visibleSql(new Date())}
      AND char_length(btrim(${column})) BETWEEN 1 AND 256
      AND strpos(lower(${column}), lower(${needle})) > 0
    GROUP BY 1 ORDER BY (lower(btrim(${column})) = lower(${needle})) DESC, count(*) DESC, 1
    LIMIT ${suggestionLimit}`;
  return rows.map(({ value }) => value);
}
