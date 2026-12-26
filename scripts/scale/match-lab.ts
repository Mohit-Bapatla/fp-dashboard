// Run with scripts/scale/lab.sh and node --conditions=react-server --import tsx.
// Never log a URL or profile. These fixtures only address the synthetic lab.
import assert from "node:assert/strict";
import { loadavg } from "node:os";
import { performance } from "node:perf_hooks";
import { prisma } from "@/lib/db/prisma";

export async function requireMatchLab() {
  const name = process.env.PGDATABASE ?? "";
  const root = process.cwd() + "/.scale";
  assert.match(name, /^fp_scale_(1000|10000|25000|50000|100000|250000)$/);
  assert.equal(
    process.env.DATABASE_URL,
    `postgresql://fp_lab@localhost:58417/${name}?host=${root}/sock`,
  );
  assert.equal(process.env.DIRECT_URL, process.env.DATABASE_URL);
  for (const key of [
    "OPENAI_API_KEY",
    "VERCEL_ENV",
    "SUPABASE_URL",
    "RESEND_API_KEY",
    "CLERK_SECRET_KEY",
  ]) {
    assert.ok(!process.env[key], "External services must be disconnected");
  }
  const [check] = await prisma.$queryRaw<Array<{ ok: boolean }>>`
    SELECT current_database() = ${name}
       AND current_user = 'fp_lab' AND inet_server_addr() IS NULL
       AND current_setting('listen_addresses') = ''
       AND current_setting('data_directory') = ${root + "/pg"} AS ok`;
  assert.ok(check.ok);
  const size = Number(name.replace("fp_scale_", ""));
  assert.equal(await prisma.opportunity.count(), size);
  const profile = await prisma.studentProfile.findUniqueOrThrow({
    where: { id: "profile-2" },
  });
  return { size, profile };
}

type Operation = () => Promise<{
  items: unknown[];
  count: number;
  payload?: unknown;
}>;

export async function matchStats() {
  const [row] = await prisma.$queryRaw<
    Array<{
      queries: number;
      dbRows: number;
      executionMs: number;
      hits: number;
      reads: number;
      temporaryWrites: number;
    }>
  >`SELECT coalesce(sum(calls),0)::float8 AS queries, coalesce(sum(rows),0)::float8 AS "dbRows",
           coalesce(sum(total_exec_time),0)::float8 AS "executionMs",
           coalesce(sum(shared_blks_hit),0)::float8 AS hits, coalesce(sum(shared_blks_read),0)::float8 AS reads,
           coalesce(sum(temp_blks_written),0)::float8 AS "temporaryWrites"
      FROM pg_stat_statements
     WHERE dbid = (SELECT oid FROM pg_database WHERE datname=current_database())
       AND query NOT ILIKE '%pg_stat_statements%'
       AND query NOT ILIKE '%pg_database%'`;
  return row;
}

export async function benchmarkMatch(
  variant: "before" | "after",
  build: (
    lab: Awaited<ReturnType<typeof requireMatchLab>>,
  ) => Record<string, Operation>,
) {
  const lab = await requireMatchLab();
  const workload = process.argv[2];
  const cycles = Number(process.argv[3] ?? "20");
  assert.ok(Number.isSafeInteger(cycles) && cycles > 0 && cycles <= 100);
  const run = build(lab)[workload];
  assert.equal(typeof run, "function");
  const times: number[] = [];
  for (let i = 0; i <= cycles; i++) {
    global.gc?.();
    const before = await matchStats();
    const cpu = process.cpuUsage();
    const t0 = performance.now();
    const result = await run();
    const ms = performance.now() - t0;
    const usage = process.cpuUsage(cpu);
    const after = await matchStats();
    const keys = Object.keys(after) as Array<keyof typeof after>;
    const delta = Object.fromEntries(
      keys.map((key) => [key, after[key] - before[key]]),
    );
    if (i) times.push(ms);
    console.log(
      JSON.stringify({
        variant,
        workload,
        n: lab.size,
        sample: i,
        end: new Date(),
        load: loadavg()[0],
        ms,
        ...delta,
        items: result.items.length,
        count: result.count,
        jsonBytes: Buffer.byteLength(
          JSON.stringify(result.payload ?? result.items),
        ),
        appCpuMs: (usage.user + usage.system) / 1000,
        maxRssKiB: process.resourceUsage().maxRSS,
      }),
    );
  }
  times.sort((a, b) => a - b);
  const pct = (p: number) => times[Math.ceil(p * times.length) - 1];
  console.log(
    JSON.stringify({
      variant,
      workload,
      n: lab.size,
      cycles,
      p50: pct(0.5),
      p95: pct(0.95),
      p99: pct(0.99),
    }),
  );
}
