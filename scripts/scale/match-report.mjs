// Emit only numeric aggregates. All source logs come from the local lab.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function lines(path) {
  return readFileSync(".scale/" + path + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map((row) => JSON.parse(row));
}
const route = process.argv[2];
let keys;
function write(row) {
  if (!keys) {
    keys = Object.keys(row);
    console.log(keys.join(","));
  }
  assert.deepEqual(Object.keys(row), keys);
  console.log(
    Object.values(row)
      .map((v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v))
      .join(","),
  );
}
const sizes = [1000, 10000, 25000, 50000, 100000];
const workloads = [
  "recommendations",
  "publicEligible",
  "bestFit",
  "swipe",
  "swipeNext",
  "saved",
];
if (route === "serial") {
  for (const size of sizes) {
    for (const variant of ["before", "after"]) {
      for (const workload of workloads) {
        if (variant === "before" && workload === "swipeNext") continue;
        const all = lines([variant, size, workload].join("-"));
        const summary = all.pop();
        const first = all.shift();
        assert.equal(first.sample, 0);
        assert.equal(all.length, summary.cycles);
        assert.ok(
          all.every(
            (r, i) =>
              r.sample === i + 1 &&
              r.n === size &&
              r.variant === variant &&
              r.workload === workload,
          ),
        );
        const avg = (key) => all.reduce((n, r) => n + r[key], 0) / all.length;
        const max = (key) => Math.max(...all.map((r) => r[key]));
        write({
          size,
          variant,
          workload,
          samples: all.length,
          firstMs: first.ms,
          p50: summary.p50,
          p95: summary.p95,
          p99: summary.p99,
          firstCalls: first.queries,
          firstRows: first.dbRows,
          meanCalls: avg("queries"),
          meanRows: avg("dbRows"),
          meanSqlMs: avg("executionMs"),
          meanAppCpuMs: avg("appCpuMs"),
          meanBufferHits: avg("hits"),
          meanBufferReads: avg("reads"),
          maxTempWrites: max("temporaryWrites"),
          maxRssKiB: max("maxRssKiB"),
          items: max("items"),
          total: max("count"),
          maxJsonBytes: max("jsonBytes"),
          lastSampleUtc: all.at(-1).end ?? "",
          peakLoad1: all[0].load ? max("load") : "",
        });
      }
    }
  }
} else if (route === "load") {
  for (const phase of ["initial", "optimized"]) {
    for (const [size, max] of [
      [10000, 1],
      [100000, 1],
      [100000, 4],
    ]) {
      const series = lines(
        "load-" + size + "-" + max + (phase === "initial" ? "" : "-optimized"),
      );
      assert.deepEqual(
        series.map((v) => v.c),
        [1, 10, 25, 50, 100],
      );
      for (const r of series) {
        assert.equal(r.samples + r.errors, r.jobs);
        assert.equal(r.pressured, false);
        write({
          phase,
          size,
          max,
          c: r.c,
          startUtc: r.start,
          endUtc: r.end,
          jobs: r.jobs,
          errors: r.errors,
          p50: r.p50,
          p95: r.p95,
          p99: r.p99,
          successfulPerSecond: r.throughput,
          peakConnections: r.connected,
          peakActive: r.active,
          peakWaiting: r.waiting,
          meanSqlQueueMs: r.meanSqlQueueMs ?? "",
          appCpuMs: r.appCpuMs,
          maxRssKiB: r.maxRssKiB,
          bytes: r.payloadBytes,
          ...r.sql,
          pressureEnd: r.pressureEnd ?? "",
          load1Start: r.loadStart?.[0] ?? "",
          load1End: r.loadEnd?.[0] ?? "",
          ...Object.fromEntries(
            Object.entries(r.routes).flatMap(([key, value]) => [
              [key + "Samples", value.samples],
              [key + "P95", value.p95],
            ]),
          ),
        });
      }
    }
  }
} else throw new Error("Specify serial or load.");
