// Standalone component test. No web server, real application session, Clerk,
// external requests or database writes. This does not verify a signed-in flow.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { prisma } from "@/lib/db/prisma";
import { discoverDetail, prepareDiscover } from "@/lib/student/discover-page";
import { requireMatchLab } from "./match-lab";

const origin = "https://component.example.invalid";
const path = "/dashboard/student/discover";

async function bundle() {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "tsx",
      contents: `
    import {createRoot} from "react-dom/client";
    import {SwipeDeck} from "@/components/campus/deck";
    let last;
    window.ack=[];
    function start(){last=performance.now();}
    for(const event of ["keydown","pointerup","click"])document.addEventListener(event,start,true);
    new MutationObserver(()=>{
      if(last===undefined||!document.querySelector("[data-card]"))return;
      const at=last;
      last=undefined;
      requestAnimationFrame(()=>window.ack.push(performance.now()-at));
    }).observe(document.getElementById("app"),{attributes:true,subtree:true,attributeFilter:["data-card"]});
    createRoot(document.getElementById("app")).render(<SwipeDeck {...window.data} persistAction={window.persistChoice} />);
  `,
    },
    plugins: [
      {
        name: "isolated-component",
        setup(builder) {
          builder.onResolve(
            { filter: /^next\/(link|image|navigation)$/ },
            ({ path }) => ({ path, namespace: "isolated" }),
          );
          builder.onLoad(
            { filter: /.*/, namespace: "isolated" },
            ({ path }) => ({
              loader: "tsx",
              resolveDir: process.cwd(),
              contents:
                path === "next/navigation"
                  ? "export function useRouter(){return {push:()=>{}}}"
                  : path === "next/link"
                    ? "export default function Link({prefetch,onNavigate,...props}){return <a {...props} />}"
                    : "export default function Image({unoptimized,...props}){return <img {...props} />}",
            }),
          );
        },
      },
    ],
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    bundle: true,
    minify: true,
    write: false,
    platform: "browser",
    outdir: ".scale/component",
  });
  const js = result.outputFiles.find((file) => file.path.endsWith(".js"))!.text;
  const styles = result.outputFiles.find((file) =>
    file.path.endsWith(".css"),
  )!.text;
  const globals = await readFile("src/app/globals.css", "utf8");
  const css =
    globals.slice(globals.indexOf("@font-face"), globals.indexOf("@theme")) +
    `
    * { box-sizing:border-box; margin:0; padding:0; border:0 solid; }
    body{font:540 1rem/1.5 var(--reading);background:var(--background);color:var(--foreground);padding:16px}
    .sr-only{position:absolute;clip-path:inset(50%);overflow:hidden;width:1px;height:1px;}
    a,button,input,select{font:inherit;color:inherit;background:none;text-decoration:none}
    img{max-width:100%;height:auto} button{cursor:pointer}
    dialog{margin:auto;background:var(--card);color:inherit}
 ` +
    styles;
  return { js, css };
}

async function main() {
  const { size, profile } = await requireMatchLab();
  const assets = await bundle();
  const browser = await chromium.launch();
  try {
    for (const mobile of [false, true]) {
      const viewport = mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 900 };
      const device = mobile ? "phone" : "desktop";
      const context = await browser.newContext({
        viewport,
        isMobile: mobile,
        hasTouch: mobile,
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      if (mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      page.setDefaultTimeout(6000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const writes: boolean[] = [];
      await page.exposeFunction(
        "persistChoice",
        async (_id: string, save: boolean) => {
          writes.push(save);
          await delay(mobile ? 240 : 45);
          return writes.length > 1;
        },
      );
      const requests: Record<string, number> = {};
      let failedBatch = false;
      let peakRows = 0;
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === path) {
          const service = await prepareDiscover(profile, url.searchParams);
          const data = {
            initial: await service.page(),
            initialQuery: url.searchParams.toString(),
            viewer: "component",
            options: service.options,
          };
          const serialized = JSON.stringify(data).replaceAll("<", "\\u003c");
          return route.fulfill({
            contentType: "text/html",
            body: `<!DOCTYPE html><html lang="en"><head><title>Isolated Discover component</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>${assets.css}</style></head><body><main id="app"></main><script>window.data=${serialized}</script><script src="/component.js"></script></body></html>`,
          });
        }
        if (url.pathname === "/component.js")
          return route.fulfill({
            body: assets.js,
            contentType: "text/javascript",
          });
        if (
          /^\/model\/(fonts|guide)\/[a-z-]+\.(woff2|webp)$/.test(url.pathname)
        )
          return route.fulfill({ path: "public" + url.pathname });
        if (url.pathname !== "/api/student/discover") return route.abort();
        const params = url.searchParams;
        assert.equal(
          route.request().headers()["x-discover-viewer"],
          "component",
        );
        const mode = params.get("mode")!;
        requests[mode] = (requests[mode] ?? 0) + 1;
        if (mode === "next" && !failedBatch) {
          failedBatch = true;
          await delay(75);
          return route.fulfill({ status: 503, json: null });
        }
        const service = await prepareDiscover(profile, params);
        const data =
          mode === "detail"
            ? await discoverDetail(profile, params.get("card")!)
            : mode === "count"
              ? { total: await service.count() }
              : mode === "next"
                ? await service.next(params.get("cursor"))
                : await service.page();
        assert(data);
        if ("rows" in data) peakRows = Math.max(peakRows, data.rows.length);
        const body = JSON.stringify(data);
        // Model response latency on the data transport, not the application shell.
        if (mobile) await delay(240 + (Buffer.byteLength(body) * 8) / 1600);
        await route.fulfill({
          body,
          contentType: "application/json",
          headers: { "Cache-Control": "private, no-store" },
        });
      });
      const card = page.locator("[data-card]");
      const active = async () => {
        await card.waitFor({ state: "visible" });
        return await card.getAttribute("data-card");
      };
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const changed = async (before: string | null) => {
        await page.waitForFunction((previous) => {
          const id = document
            .querySelector("[data-card]")
            ?.getAttribute("data-card");
          return id && id !== previous;
        }, before);
      };
      try {
        await page.goto(origin + path);
        const first = await active();
        await page.evaluate(() => document.fonts.ready);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await page.screenshot({
          path: ".scale/deck-" + device + ".png",
          fullPage: true,
        });
        await button("View details").click();
        await page.getByText("Full listing", { exact: true }).waitFor();
        await button("Close opportunity details").click();
        await page.locator("dialog[open]").waitFor({ state: "hidden" });
        assert.equal(await active(), first);
        const surface = page.locator("[data-card] article").first();
        await surface.scrollIntoViewIfNeeded();
        const box = (await surface.boundingBox())!;
        const y = Math.round(box.y + box.height * 0.55);
        const x = Math.round(box.x + box.width * 0.75);
        if (mobile) {
          const point = (dx: number) => [{ x: x - dx, y }];
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: point(0),
          });
          for (let dx = 15; dx <= 150; dx += 15)
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: point(dx),
            });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        } else {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x - 170, y, { steps: 10 });
          await page.mouse.up();
        }
        await changed(first);
        const second = await active();
        await button("Save").click();
        await changed(second);
        await button("Retry save").click();
        await page
          .locator("p[role=status]")
          .filter({ hasText: /Added to Saved/ })
          .waitFor();
        await button("Undo").click();
        assert.equal(await active(), second);
        await page.waitForFunction(
          () => !document.body.innerText.includes("Updating Saved"),
        );
        assert.deepEqual(writes, [true, true, false]);
        const seen = new Set([first, second]);
        const deck = page.getByRole("group", { name: "Opportunity deck" });
        await deck.focus();
        for (let i = 0; i < 37; i++) {
          const before = await active();
          await page.keyboard.press("ArrowLeft");
          await changed(before);
          const id = await active();
          assert(!seen.has(id), "Duplicate card");
          seen.add(id);
          if (i === 11) await button("Retry").click();
          assert((await page.locator("article").count()) <= 2);
          await delay(mobile ? 72 : 25);
        }
        const bookmarked = await active();
        await page.waitForURL(
          (url) => url.searchParams.get("card") === bookmarked,
        );
        const ack = await page.evaluate(
          () => (window as unknown as { ack: number[] }).ack,
        );
        ack.sort((a, b) => a - b);
        assert(ack.length >= 30);
        await page.reload();
        assert.equal(await active(), bookmarked);
        await button("All filters").click();
        await page
          .locator('dialog select[name="type"]')
          .selectOption("RESEARCH");
        await page.getByRole("button", { name: /^Show [0-9,]+ match/ }).click();
        await page.waitForURL(
          (url) => url.searchParams.get("type") === "RESEARCH",
        );
        await active();
        await page.goBack();
        await page.waitForURL(
          (url) => url.searchParams.get("card") === bookmarked,
        );
        assert.equal(await active(), bookmarked);
        const final = await prisma.opportunity.findFirstOrThrow({
          where: studentDirectoryOpportunityWhere(),
          orderBy: [
            { publishedAt: { sort: "asc", nulls: "last" } },
            { createdAt: "asc" },
            { id: "desc" },
          ],
          select: { id: true },
        });
        await page.goto(
          origin + path + "?card=" + encodeURIComponent(final.id),
        );
        assert.equal(await active(), final.id);
        await button("Skip").click();
        await button("Restart deck").waitFor();
        await button("Undo").click();
        assert.equal(await active(), final.id);
        await button("Skip").click();
        await button("Restart deck").click();
        assert.equal(await active(), first);
        assert.equal(peakRows, 16);
        assert.deepEqual(errors, []);
        console.log(
          JSON.stringify({
            size,
            device,
            viewport,
            cpu: mobile ? 4 : 1,
            requests,
            peakRows,
            unique: seen.size,
            samples: ack.length,
            ackP50: ack[Math.ceil(ack.length * 0.5) - 1],
            ackP95: ack[Math.ceil(ack.length * 0.95) - 1],
            ackMax: ack.at(-1),
          }),
        );
      } catch (error) {
        console.error(
          device,
          errors,
          requests,
          await page.locator("body").innerText(),
        );
        await page.screenshot({
          path: ".scale/deck-error-" + device + ".png",
          fullPage: true,
        });
        throw error;
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
main().finally(() => prisma.$disconnect());
