import { chromium } from "playwright";
import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const label = process.env.LAB_LABEL;
if (!label || !/^[a-z0-9-]+$/.test(label))
  throw Error("Invalid lab output label");
const base = "http://127.0.0.1:34591";
const browser = await chromium.launch();
try {
  for (const path of ["/support", "/explore", "/support", "/", "/support"]) {
    if (
      process.platform === "darwin" &&
      execFileSync("sysctl", ["-n", "kern.memorystatus_vm_pressure_level"], {
        encoding: "utf8",
      }).trim() !== "1"
    )
      break;
    const context = await browser.newContext({
      viewport: { width: 360, height: 800 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    try {
      await context.route("**/*", (r) =>
        new URL(r.request().url()).origin === base ? r.continue() : r.abort(),
      );
      await context.addInitScript(() => {
        window.fpPaint = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            const el = e.element;
            window.fpPaint.push({
              at: e.startTime,
              size: e.size,
              load: e.loadTime,
              url: e.url || null,
              el: el?.nodeName,
              cls: el?.className,
              ancestor: el?.parentElement?.className,
            });
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      const p = await context.newPage();
      const session = await context.newCDPSession(p);
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 125,
        downloadThroughput: 200000,
        uploadThroughput: 93750,
      });
      const res = await p.goto(base + path, { waitUntil: "load" });
      if (!res?.ok()) throw Error("Missing page");
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(950);
      const info = await p.evaluate(() => ({
        paint: window.fpPaint,
        resources: performance
          .getEntriesByType("resource")
          .filter((s) => s.transferSize > 1000)
          .map((s) => ({
            url: s.name.replace(location.origin, ""),
            start: s.startTime,
            done: s.responseEnd,
            bytes: s.transferSize,
            kind: s.initiatorType,
          })),
        images: [...document.images]
          .map((img) => ({
            name: img.currentSrc.replace(location.origin, ""),
            top: img.getBoundingClientRect().top,
            width: img.clientWidth,
            natural: img.naturalWidth,
            loading: img.loading,
            priority: img.fetchPriority,
          }))
          .filter((img) => img.name),
      }));
      appendFileSync(
        ".scale/" + label + "-paint.jsonl",
        JSON.stringify({ path, ...info }) + "\n",
      );
      console.log(path, info.paint.at(-1));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
