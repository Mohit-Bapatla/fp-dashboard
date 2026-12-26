import "server-only";
import { prisma } from "@/lib/db/prisma";

type Snapshot<T> = { value: T; nextDeadline: Date | null };
const maxAgeMs = 60_000;

// Each call site owns exactly one entry. Accept no inputs that could vary by
// visitor. Only wrap catalog aggregates with a single, public visibility rule.
export function publicCatalogCache<T>(
  load: (now: Date) => Promise<Snapshot<T>>,
) {
  let entry: { token: bigint; expires: number; value: T } | undefined;
  let pending:
    | { token: bigint; result: Promise<{ value: T; expires: number }> }
    | undefined;
  return async function read(): Promise<T> {
    const [row] = await prisma.$queryRaw<{ revision: bigint }[]>`
      SELECT revision FROM "PublicCatalogRevision" WHERE id = 1`;
    if (!row) throw new Error("Missing public catalog revision");
    const token = row.revision;
    const now = Date.now();
    if (entry?.token === token && now < entry.expires) return entry.value;
    if (pending?.token === token) {
      const fresh = await pending.result;
      if (Date.now() < fresh.expires) return fresh.value;
      return read();
    }
    const result = load(new Date(now)).then(({ value, nextDeadline }) => {
      const expires = Math.min(
        now + maxAgeMs,
        nextDeadline?.getTime() ?? Infinity,
      );
      if (!Number.isFinite(expires))
        throw new Error("Invalid catalog deadline");
      return { value, expires };
    });
    pending = { token, result };
    try {
      const snapshot = await result;
      if (pending?.result === result) entry = { token, ...snapshot };
      // A request that spans a deadline must not populate later responses.
      // The initiating caller gets a consistent as-of-query aggregate.
      return snapshot.value;
    } finally {
      if (pending?.result === result) pending = undefined;
    }
  };
}
