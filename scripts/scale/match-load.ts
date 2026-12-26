import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { availableParallelism, loadavg } from "node:os";
import type { Pool } from "pg";
import { prisma } from "@/lib/db/prisma";
import { getRecommendedOpportunities } from "@/lib/matching/recommendations";
import { getPublicOpportunityPage } from "@/lib/public/opportunities";
import { getStudentDirectoryPage } from "@/lib/student/directory-page";
import { prepareDiscover } from "@/lib/student/discover-page";
import { getDirectoryFilters } from "@/lib/student/opportunity-filters";
import { getStudentSavedPage } from "@/lib/student/saved-page";
import { matchStats, requireMatchLab } from "./match-lab";

const routes = [
  "swipe",
  "recommendations",
  "recent",
  "saved",
  "bestFit",
  "swipeNext",
  "recommendations",
  "publicEligible",
  "swipe",
  "recent",
] as const;
type Route = (typeof routes)[number];
const pct = (values: number[], p: number) =>
  values.length
    ? [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
    : null;
function quantiles(times: number[]) {
  return {
    samples: times.length,
    p50: pct(times, 0.5),
    p95: pct(times, 0.95),
    p99: pct(times, 0.99),
  };
}

function pressure() {
  return process.platform === "darwin"
    ? Number(
        execFileSync(
          "/usr/sbin/sysctl",
          ["-n", "kern.memorystatus_vm_pressure_level"],
          { encoding: "utf8" },
        ).trim(),
      )
    : 1;
}

async function main() {
  assert.equal(pressure(), 1);
  const { size, profile } = await requireMatchLab();
  const max = Number(process.argv[2]);
  assert([1, 4, 8].includes(max));
  // Change only the in-memory pool of this isolated process after checking
  // the real socket. Application defaults and deployment settings stay intact.
  const pool = (
    globalThis as typeof globalThis & { runtimeDatabase: { pool: Pool } }
  ).runtimeDatabase.pool;
  assert.equal(pool.options.max, 1);
  pool.options.max = max;
  const profiles = await prisma.studentProfile.findMany({
    where: {
      id: { in: Array.from({ length: 100 }, (_, i) => "profile-" + (i + 1)) },
    },
    take: 100,
    orderBy: { id: "asc" },
  });
  assert.equal(profiles.length, 100);
  const cursor = (
    await (await prepareDiscover(profile, new URLSearchParams())).page()
  ).next?.cursor;
  assert(cursor);
  const options = {
    locations: [],
    paidStatuses: [],
    remoteTypes: [],
    specialties: [],
  };
  const recent = getDirectoryFilters({}, options, "student");
  const best = getDirectoryFilters({ sort: "best-fit" }, options, "student");
  async function call(route: Route, index: number) {
    const person =
      profiles[(index * 37 + Math.floor(index / 100)) % profiles.length];
    switch (route) {
      case "swipe": {
        const deck = await prepareDiscover(person, new URLSearchParams());
        const initial = await deck.page();
        assert(initial.rows.length <= 16);
        return { initial, options: deck.options };
      }
      case "swipeNext": {
        const batch = await (
          await prepareDiscover(person, new URLSearchParams())
        ).next(cursor!);
        assert(batch && batch.rows.length <= 16);
        return batch;
      }
      case "recommendations": {
        const items = await getRecommendedOpportunities(person.id);
        assert(items.length <= 6);
        return items;
      }
      case "bestFit":
      case "recent": {
        const page = await getStudentDirectoryPage({
          profile: person,
          filters: route === "recent" ? recent : best,
          requestedPage: 1,
        });
        assert(page.listings.length <= 12);
        return page;
      }
      case "publicEligible": {
        const page = await getPublicOpportunityPage(
          {},
          { student: person, category: "STRONG_MATCH" },
        );
        assert(page.opportunities.length <= 12);
        return page;
      }
      case "saved": {
        const page = await getStudentSavedPage(person.id, 1);
        assert(page.items.length <= 20);
        return page;
      }
    }
  }
  for (const [index, route] of routes.entries()) await call(route, index);
  for (const c of [1, 10, 25, 50, 100]) {
    if (pressure() !== 1)
      throw new Error("System memory pressure has increased.");
    global.gc?.();
    const before = await matchStats();
    let connected = pool.totalCount,
      active = 0,
      waiting = 0;
    // Integrate the observed pending query count for a queue-time estimate.
    // This is a 10 ms sample, not instrumentation of individual SQL calls.
    let prior = performance.now(),
      priorCount = 0,
      queueAreaMs = 0;
    const observe = () => {
      const now = performance.now();
      queueAreaMs += ((priorCount + pool.waitingCount) * (now - prior)) / 2;
      priorCount = pool.waitingCount;
      prior = now;
      connected = Math.max(connected, pool.totalCount);
      active = Math.max(active, pool.totalCount - pool.idleCount);
      waiting = Math.max(waiting, pool.waitingCount);
    };
    const monitor = setInterval(observe, 10);
    let pressured = false;
    const guard = setInterval(() => {
      if (pressure() !== 1) pressured = true;
    }, 350);
    const jobs = Math.max(20, 2 * c);
    const samples: Array<{
      route: Route;
      ms: number;
      bytes: number;
      error: string | null;
    }> = [];
    const start = new Date();
    const loadStart = loadavg();
    const cpu = process.cpuUsage();
    const clock = performance.now();
    let next = 0,
      failures = 0;
    await Promise.all(
      Array.from({ length: c }, async () => {
        for (;;) {
          const index = next++;
          if (index >= jobs || pressured || failures > 1) return;
          const route = routes[index % routes.length];
          const t0 = performance.now();
          let error: string | null = null;
          let bytes = 0;
          try {
            const value = await call(route, index);
            bytes = Buffer.byteLength(JSON.stringify(value));
          } catch (reason) {
            error = reason instanceof Error ? reason.name : "unknown";
            failures++;
          }
          samples.push({ route, ms: performance.now() - t0, bytes, error });
          observe();
        }
      }),
    );
    clearInterval(monitor);
    clearInterval(guard);
    const elapsed = performance.now() - clock;
    const consumed = process.cpuUsage(cpu);
    const after = await matchStats();
    const sql = Object.fromEntries(
      (Object.keys(after) as Array<keyof typeof after>).map((k) => [
        k,
        after[k] - before[k],
      ]),
    );
    const good = samples.filter((s) => !s.error);
    const errors = samples.filter((s) => s.error);
    console.log(
      JSON.stringify({
        size,
        max,
        c,
        start,
        end: new Date(),
        loadStart,
        loadEnd: loadavg(),
        pressureEnd: pressure(),
        jobs,
        pressured,
        elapsed,
        throughput: (good.length * 1000) / elapsed,
        errors: errors.length,
        errorClasses: [...new Set(errors.map((s) => s.error))],
        ...quantiles(good.map((s) => s.ms)),
        appCpuMs: (consumed.user + consumed.system) / 1000,
        cores: availableParallelism(),
        maxRssKiB: process.resourceUsage().maxRSS,
        meanSqlQueueMs: sql.queries > 0 ? queueAreaMs / sql.queries : null,
        connected,
        active,
        waiting,
        payloadBytes: good.reduce((n, s) => n + s.bytes, 0),
        sql,
        routes: Object.fromEntries(
          [...new Set(routes)].map((name) => [
            name,
            quantiles(good.filter((s) => s.route === name).map((s) => s.ms)),
          ]),
        ),
      }),
    );
    if (pressured) throw new Error("System memory pressure has increased.");
    if (errors.length || connected > max) break;
  }
}
main().finally(() => prisma.$disconnect());
