import "server-only";
import { Prisma } from "@/generated/prisma/client";

export type DeckSort = "newest" | "deadline" | "recently-verified";
export type DeckAnchor = {
  id: string;
  publishedAt: Date | null;
  createdAt: Date;
  deadline: Date | null;
  lastVerifiedAt: Date | null;
};

export function validCardId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
}

// A cursor contains only an ordering boundary from a visible card. It never
// authorizes a read or substitutes for the account, filters or visibility.
export function makeDeckCursor(sort: DeckSort, row: DeckAnchor) {
  const first =
    sort === "newest"
      ? row.createdAt
      : sort === "deadline"
        ? row.deadline
        : row.lastVerifiedAt;
  return JSON.stringify([
    sort,
    row.id,
    row.publishedAt?.getTime() ?? null,
    first?.getTime() ?? null,
  ]);
}
export function readDeckCursor(
  sort: DeckSort,
  value: string | null,
): DeckAnchor | null {
  if (!value || value.length > 320) return null;
  let input: unknown;
  try {
    input = JSON.parse(value);
  } catch {
    return null;
  }
  if (!Array.isArray(input) || input.length !== 4) return null;
  const [order, id, published, first] = input;
  const date = (n: unknown) =>
    n === null ||
    (typeof n === "number" &&
      Number.isSafeInteger(n) &&
      n >= -62135596800000 &&
      n < 253402300800000);
  if (
    order !== sort ||
    !validCardId(id) ||
    !date(published) ||
    !date(first) ||
    (order === "newest" && first === null)
  )
    return null;
  const primary = first === null ? null : new Date(first);
  return {
    id,
    publishedAt: published === null ? null : new Date(published),
    createdAt: primary ?? new Date(0),
    deadline: primary,
    lastVerifiedAt: primary,
  };
}

// Keep in sync with directoryOrderSql. The leading bound is explicit for
// index range scans. Published timestamps sort DESC NULLS FIRST. Deadline and
// verification put missing values last in both cases.
export function deckBoundarySql(
  sort: DeckSort,
  row: DeckAnchor,
  inclusive: boolean,
) {
  const id = inclusive
    ? Prisma.sql`o.id >= ${row.id}`
    : Prisma.sql`o.id > ${row.id}`;
  const created = row.createdAt.toISOString();
  const tail =
    sort === "newest"
      ? Prisma.sql`(o."createdAt" < ${created}::timestamp OR (o."createdAt"=${created}::timestamp AND ${id}))`
      : id;
  const time = row.publishedAt?.toISOString();
  const published = time
    ? Prisma.sql`(o."publishedAt" <= ${time}::timestamp AND (o."publishedAt"<${time}::timestamp OR ${tail}))`
    : Prisma.sql`(o."publishedAt" IS NOT NULL OR ${tail})`;
  if (sort === "newest") return published;
  const deadline = sort === "deadline";
  const field = deadline
    ? Prisma.sql`o.deadline`
    : Prisma.sql`o."lastVerifiedAt"`;
  const date = (deadline ? row.deadline : row.lastVerifiedAt)?.toISOString();
  if (!date) return Prisma.sql`(${field} IS NULL AND ${published})`;
  const past = deadline
    ? Prisma.sql`${field} > ${date}::timestamp`
    : Prisma.sql`${field} < ${date}::timestamp`;
  return Prisma.sql`(${field} IS NULL OR ${past} OR (${field} = ${date}::timestamp AND ${published}))`;
}
