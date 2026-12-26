import { chromium, webkit } from "playwright";
import { appendFileSync } from "node:fs";
const label = process.env.LAB_LABEL || "before";
if (!/^[a-z0-9-]+$/.test(label)) throw Error();
const base = "http://127.0.0.1:34591";
const routes = [
  "/",
  "/opportunities",
  "/opportunities?q=research",
  "/opportunities/lab-12",
  "/explore",
  "/resources",
  "/support",
];
for (const [engine, width, height, cpu] of [
  [chromium, 1440, 960, 1],
  [chromium, 390, 844, 1],
  [chromium, 360, 800, 4],
  [webkit, 390, 844, 1],
  [webkit, 768, 1024, 1],
]) {
  const browser = await engine.launch();
  try {
    const ctx = await browser.newContext({
      viewport: { width, height },
      isMobile: width <= 768,
      hasTouch: width <= 768,
      reducedMotion: "reduce",
    });
    // Keep synthetic testing local. Do not follow external images, analytics or auth requests.
    await ctx.route("**/*", (r) =>
      new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
    );
    await ctx.addInitScript(() => {
      const metrics = (window.fpLab = {
        lcp: 0,
        cls: 0,
        event: 0,
        shifts: [],
        long: 0,
      });
      for (const type of [
        "largest-contentful-paint",
        "layout-shift",
        "event",
        "longtask",
      ]) {
        if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (type === "largest-contentful-paint") metrics.lcp = e.startTime;
            if (type === "layout-shift" && !e.hadRecentInput) {
              metrics.shifts.push([e.startTime, e.value]);
              let first = -1,
                last = -1,
                sum = 0;
              for (const [at, val] of metrics.shifts) {
                if (first < 0 || at - last >= 1000 || at - first >= 5000) {
                  first = at;
                  sum = 0;
                }
                last = at;
                sum += val;
                metrics.cls = Math.max(metrics.cls, sum);
              }
            }
            if (type === "event")
              metrics.event = Math.max(metrics.event, e.duration);
            if (type === "longtask") metrics.long += e.duration;
          }
        }).observe({ type, buffered: true, durationThreshold: 16 });
      }
    });
    const page = await ctx.newPage();
    if (cpu > 1) {
      const session = await ctx.newCDPSession(page);
      await session.send("Emulation.setCPUThrottlingRate", { rate: cpu });
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 125,
        downloadThroughput: 200000,
        uploadThroughput: 93750,
      });
    }
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.name));
    for (const route of routes) {
      try {
        const response = await page.goto(base + route, {
          waitUntil: "load",
          timeout: 90000,
        });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(900);
        const report = await page.evaluate(() => {
          const n = performance.getEntriesByType("navigation")[0],
            r = performance.getEntriesByType("resource");
          return {
            ...window.fpLab,
            ttfb: n.responseStart,
            load: n.loadEventEnd,
            html: n.encodedBodySize,
            bytes: r.reduce((s, e) => s + e.transferSize, n.transferSize),
            js: r
              .filter((e) => e.name.includes(".js"))
              .reduce((s, e) => s + e.encodedBodySize, 0),
            overflow: document.documentElement.scrollWidth - innerWidth,
            h1: document.querySelector("h1")?.innerText,
            dom: document.getElementsByTagName("*").length,
            heap: performance.memory?.usedJSHeapSize,
          };
        });
        if (["/", "/opportunities", "/explore"].includes(route))
          await page.screenshot({
            path:
              ".scale/" +
              label +
              "-" +
              engine.name() +
              "-" +
              width +
              "-" +
              (route.slice(1) || "home") +
              ".png",
            animations: "disabled",
            fullPage: route === "/",
          });
        const row = {
          label,
          browser: engine.name(),
          width,
          height,
          cpu,
          route,
          status: response.status(),
          errors: errors.splice(0),
          ...report,
        };
        appendFileSync(
          ".scale/" + label + "-browser.jsonl",
          JSON.stringify(row) + "\n",
        );
        console.log(
          width,
          route,
          row.status,
          Math.round(row.lcp),
          row.cls,
          row.overflow,
        );
      } catch (error) {
        console.error(width, route, error.message.slice(0, 200));
        process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
  }
}
