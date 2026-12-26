import { appendFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { get } from "node:http";
const label = process.env.LAB_LABEL || "before";
if (!/^[a-z0-9-]+$/.test(label)) throw Error("label");
const base = "http://127.0.0.1:34591";
const routes = [
  "/opportunities",
  "/opportunities?q=research",
  "/opportunities/lab-12",
  "/",
  "/opportunities?type=RESEARCH",
  "/opportunities/lab-12",
  "/opportunities?page=2",
  "/resources",
  "/opportunities?sort=deadline",
  "/explore",
];
const run = (route) =>
  new Promise((resolve) => {
    const start = performance.now();
    const req = get(
      base + route,
      { headers: { accept: "text/html", "accept-encoding": "identity" } },
      (res) => {
        let bytes = 0;
        const chunks = [];
        res.on("data", (chunk) => {
          bytes += chunk.length;
          if (bytes < 2e6) chunks.push(chunk);
        });
        res.on("end", () => {
          const html = Buffer.concat(chunks).toString();
          const valid =
            res.statusCode === 200 &&
            html.includes("<h1") &&
            !html.includes("data-dgst=") &&
            !html.includes("Application error") &&
            (!route.startsWith("/opportunities/lab-") ||
              html.includes("Cohort 12")) &&
            (!route.startsWith("/opportunities") || html.includes("lab-"));
          resolve({
            route,
            bytes,
            status: res.statusCode,
            valid,
            ms: performance.now() - start,
          });
        });
        res.on("error", () =>
          resolve({ route, valid: false, ms: performance.now() - start }),
        );
      },
    );
    req.setTimeout(30000, () => req.destroy());
    req.on("error", () =>
      resolve({ route, valid: false, ms: performance.now() - start }),
    );
  });
for (const route of routes) {
  const r = await run(route);
  if (!r.valid) {
    console.error("preflight", r);
    process.exit(1);
  }
}
for (const c of (process.env.LAB_LEVELS || "1,10,25,50,100")
  .split(",")
  .map(Number)) {
  if (![1, 10, 25, 50, 100, 250, 500].includes(c)) throw Error("unsafe level");
  const start = performance.now();
  let next = 0;
  const results = [];
  await Promise.all(
    Array.from({ length: c }, async () => {
      while (next < Math.max(c * 2, 30)) {
        const i = next++;
        results.push(await run(routes[i % routes.length]));
      }
    }),
  );
  const duration = (performance.now() - start) / 1000;
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const n = times.length;
  const errors = results.filter((r) => !r.valid).length;
  const pct = (q) => Math.round(times[Math.ceil(q * n) - 1]);
  const row = {
    c,
    n,
    errors,
    duration,
    successRps: (n - errors) / duration,
    p50: pct(0.5),
    p95: pct(0.95),
    p99: pct(0.99),
  };
  console.log(row);
  appendFileSync(
    ".scale/" + label + "-http.jsonl",
    JSON.stringify({ ...row, results }) + "\n",
  );
  if (errors / n > 0.2) {
    console.warn("Stopped at sustained errors");
    break;
  }
}
