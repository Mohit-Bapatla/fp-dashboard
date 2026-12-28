import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";

import { expect, test } from "./fixtures";

const mobileViewports = [
  { height: 852, width: 393 },
  { height: 932, width: 430 },
  { height: 844, width: 390 },
  { height: 812, width: 375 },
  { height: 800, width: 360 },
  { height: 700, width: 320 },
] as const;

const interactionViewports = mobileViewports.filter(({ width }) =>
  [390, 320].includes(width),
);

const affectedRoutes = ["/", "/students", "/partners"] as const;

const expectedSocialLinks = [
  {
    href: "https://www.instagram.com/futurephysiciansmedia/",
    label: "Follow Future Physicians on Instagram",
  },
  {
    href: "https://www.tiktok.com/@futurephysicians.org",
    label: "Follow Future Physicians on TikTok",
  },
  {
    href: "https://www.linkedin.com/company/104746121/",
    label: "Follow Future Physicians on LinkedIn",
  },
] as const;

const expectedFooterIconLinks = [
  ...expectedSocialLinks,
  {
    href: "https://futurephysicians.substack.com/",
    label: "Read on Substack — Future Physicians newsletter",
  },
] as const;

const accessibilityTags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
] as const;

type VisibleBox = {
  height: number;
  width: number;
  x: number;
  y: number;
};

async function waitForStableLayout(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

async function visibleBoxes(locator: Locator): Promise<VisibleBox[]> {
  return locator.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const rendered =
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0;

      return rendered
        ? [
            {
              height: rect.height,
              width: rect.width,
              x: rect.x,
              y: rect.y,
            },
          ]
        : [];
    }),
  );
}

async function expectHorizontallyInViewport(
  page: Page,
  locator: Locator,
  label: string,
) {
  const [boxes, clientWidth] = await Promise.all([
    visibleBoxes(locator),
    page.evaluate(() => document.documentElement.clientWidth),
  ]);

  expect(boxes.length, `${label} should have a visible box`).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(
      box.x,
      `${label} extended past the left viewport edge`,
    ).toBeGreaterThanOrEqual(-1);
    expect(
      box.x + box.width,
      `${label} extended past the right viewport edge`,
    ).toBeLessThanOrEqual(clientWidth + 1);
  }
}

async function expectTouchTargets(locator: Locator, label: string) {
  const boxes = await visibleBoxes(locator);
  expect(boxes.length, `${label} should have a visible box`).toBeGreaterThan(0);

  for (const box of boxes) {
    expect(
      box.width,
      `${label} should be at least 44px wide`,
    ).toBeGreaterThanOrEqual(43.5);
    expect(
      box.height,
      `${label} should be at least 44px tall`,
    ).toBeGreaterThanOrEqual(43.5);
  }
}

async function expectOwnContentFits(locator: Locator, label: string) {
  const measurements = await locator.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const rendered =
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0;

      return rendered
        ? [
            {
              clientWidth: element.clientWidth,
              scrollWidth: element.scrollWidth,
            },
          ]
        : [];
    }),
  );

  expect(
    measurements.length,
    `${label} should have a visible content box`,
  ).toBeGreaterThan(0);
  for (const measurement of measurements) {
    expect(
      measurement.scrollWidth,
      `${label} content should not be horizontally clipped`,
    ).toBeLessThanOrEqual(measurement.clientWidth + 1);
  }
}

async function assertNoPageOverflow(
  page: Page,
  label: string,
  testInfo: TestInfo,
) {
  const layout = await page.evaluate(() => {
    const clientWidth = document.documentElement.clientWidth;
    const htmlOverflowX = getComputedStyle(document.documentElement).overflowX;
    const bodyOverflowX = getComputedStyle(document.body).overflowX;
    const blockedOverflowValues = new Set(["clip", "hidden"]);
    const offenders = [...document.body.querySelectorAll<HTMLElement>("*")]
      .flatMap((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const rendered =
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 0 &&
          rect.height > 0;
        const outside = rect.left < -1 || rect.right > clientWidth + 1;

        if (!rendered || !outside) return [];

        return [
          {
            ariaLabel: element.getAttribute("aria-label"),
            className: element.className,
            left: rect.left,
            outerHTML: element.outerHTML.slice(0, 240),
            right: rect.right,
            tagName: element.tagName.toLowerCase(),
          },
        ];
      })
      .slice(0, 30);

    return {
      bodyOverflowX,
      clientWidth,
      globalOverflowClipping:
        blockedOverflowValues.has(htmlOverflowX) ||
        blockedOverflowValues.has(bodyOverflowX),
      htmlOverflowX,
      offenders,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });

  if (
    layout.globalOverflowClipping ||
    layout.scrollWidth > layout.clientWidth + 1
  ) {
    await testInfo.attach("mobile-overflow-diagnostics", {
      body: Buffer.from(JSON.stringify({ label, ...layout }, null, 2)),
      contentType: "application/json",
    });
  }

  expect(
    layout.htmlOverflowX,
    `${label} must not mask overflow on html`,
  ).not.toMatch(/^(?:clip|hidden)$/);
  expect(
    layout.bodyOverflowX,
    `${label} must not mask overflow on body`,
  ).not.toMatch(/^(?:clip|hidden)$/);
  expect(
    layout.scrollWidth,
    `${label} overflowed: scrollWidth=${layout.scrollWidth}, clientWidth=${layout.clientWidth}`,
  ).toBeLessThanOrEqual(layout.clientWidth + 1);
}

const scenarios = {
  "/students": ["#application-guide", "#application-kit"],
  "/partners": ["#steps"],
  "/chapters": ["#chapter-life", "#chapter-steps", "#exp-meet-title"],
  "/support": ["#ways-to-help", "#grants"],
  "/about": ["#pathways", "#commitments"],
} as const;

test.use({ hasTouch: true });

for (const route of affectedRoutes) {
  for (const viewport of mobileViewports) {
    test(`${route} fits at ${viewport.width}px without masked page overflow`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await page.goto(route);
      await waitForStableLayout(page);
      await assertNoPageOverflow(page, route, testInfo);
      const controls = page.locator(
        "header.fp-mast a:visible, header.fp-mast button:visible, main button:visible, main .fp-button, main .gate",
      );
      await expectHorizontallyInViewport(page, controls, "Campus controls");
      await expectTouchTargets(
        page.locator(
          "header.fp-mast button:visible, .fp-browse, main .fp-button, main .gate",
        ),
        "Navigation and calls to action",
      );
      await expectOwnContentFits(
        page.locator("main h1, main h2"),
        "Section headings",
      );
      const images = page.locator("main img:visible");
      expect(await images.count()).toBeGreaterThan(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
      const missingSize = await images.evaluateAll((elements) =>
        elements
          .filter(
            (el) => !el.hasAttribute("width") || !el.hasAttribute("height"),
          )
          .map((el) => el.getAttribute("src")),
      );
      expect(missingSize).toEqual([]);
    });
  }
}

for (const viewport of interactionViewports) {
  test(`mobile campus, program and impact controls fit at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator(".campus-link").tap();
    await expect(page.locator("#campus-title")).toBeInViewport();
    for (const [id, button, panel] of [
      ["campus", "Next campus location", "#destination"],
      ["programs", "Next program", "#program-info"],
    ]) {
      const section = page.locator("#" + id);
      const next = section.getByRole("button", { name: button, exact: true });
      await expectTouchTargets(next, button);
      for (let index = 1; index <= 4; index++) {
        await next.tap();
        await expect(section).toHaveAttribute("data-index", String(index % 4));
        const heading = section.locator(panel).getByRole("heading");
        await expect(heading).toHaveCount(1);
        await expectHorizontallyInViewport(page, heading, button);
        await assertNoPageOverflow(page, button, testInfo);
      }
    }
    await page.getByRole("button", { name: "All figures" }).tap();
    await expect(page.locator("#metrics").getByRole("heading")).toHaveCount(4);
    await expectOwnContentFits(page.locator(".metric-story"), "Impact report");
    await page.getByRole("button", { name: "Show mural" }).tap();
    await expect(page.locator("#metrics").getByRole("heading")).toHaveCount(1);
  });

  test(`mobile opportunity search, filters and recovery at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto("/opportunities");
    const search = page.getByRole("searchbox", {
      name: "Search opportunities",
      exact: true,
    });
    await expect(search).toBeVisible();
    await expectHorizontallyInViewport(page, search, "Opportunity search");
    const open = page.getByRole("button", { name: /^Filters/ });
    await expectTouchTargets(open, "Filter drawer");
    await open.tap();
    const sheet = page.getByRole("dialog", { name: "Search and filters" });
    await expect(sheet).toBeVisible();
    await expectHorizontallyInViewport(page, sheet, "Filter drawer");
    await sheet.getByRole("searchbox").fill("unmatched-campus-query-9cfd");
    await sheet.getByLabel("Opportunity type").selectOption("RESEARCH");
    await sheet.getByRole("button", { name: "Apply filters" }).tap();
    await expect(sheet).toBeHidden();
    await expect(search).toHaveValue("unmatched-campus-query-9cfd");
    const results = page.getByRole("region", {
      name: /^0 verified opportunities/,
    });
    await expect(results).toBeVisible();
    await expect(results.getByRole("status")).toHaveText(
      "0 opportunities found.",
    );
    const reset = results.getByText(/Reset filters|Clear all filters/i).first();
    await reset.tap();
    await expect(search).toHaveValue("");
    await expect(page).toHaveURL(/\/opportunities$/);
    await assertNoPageOverflow(page, "Directory", testInfo);
  });

  for (const [route, sections] of Object.entries(scenarios)) {
    test(`${route} shows one bounded guide at a time at ${viewport.width}px`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await page.goto(route);
      await waitForStableLayout(page);
      for (const selector of sections) {
        const section = page
          .locator(selector)
          .locator("xpath=ancestor-or-self::section[1]");
        const buttons = section.locator("button[data-preview]");
        const count = await buttons.count();
        expect(count, selector).toBeGreaterThanOrEqual(3);
        await expectHorizontallyInViewport(page, buttons, selector);
        for (const button of await buttons.all()) {
          const target = await button.getAttribute("aria-controls");
          const panel = page.locator("#" + target);
          const original = await panel.boundingBox();
          await button.tap();
          await expect(button).toHaveAttribute("aria-pressed", "true");
          await expect(panel.locator("[data-shown=true]")).toHaveCount(1);
          await expect(
            panel.locator("[data-shown=false]:not([inert])"),
          ).toHaveCount(0);
          await expectHorizontallyInViewport(page, panel, selector);
          expect((await panel.boundingBox())!.height).toBeCloseTo(
            original!.height,
            0,
          );
          await assertNoPageOverflow(page, selector, testInfo);
        }
      }
    });
  }
}

test("on a short phone the activated chapter entry comes into view", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/chapters");
  await page.getByRole("button", { name: "Stop 2 · Service" }).tap();
  const entry = page
    .locator("#gd-reader")
    .getByRole("heading", { name: "Plan a supply drive." });
  await expect(entry).toBeInViewport({ ratio: 1 });
  const bounds = await entry.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(63);
});

test("short landscape screens can scroll from Explore to account links and dismiss the menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open navigation menu" });
  await open.tap();
  const dialog = page.getByRole("dialog");
  await dialog.locator("summary").tap();
  const opportunities = dialog.getByRole("link", {
    name: "Opportunities",
    exact: true,
  });
  await expect(opportunities).toBeInViewport();
  const account = dialog.getByRole("link", { name: "Sign In", exact: true });
  await account.scrollIntoViewIfNeeded();
  await expect(account).toBeInViewport({ ratio: 1 });
  const close = dialog.getByRole("button", { name: "Close navigation menu" });
  await expect(close).toBeInViewport();
  await close.tap();
  await expect(dialog).toBeHidden();
});

for (const viewport of mobileViewports.filter(({ width }) =>
  [430, 320].includes(width),
)) {
  test(`footer exposes social icons and newsletter action at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(viewport);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const footer = page.getByRole("contentinfo");
    const socialLinks = footer.locator("[data-social-link]");
    await expect(socialLinks).toHaveCount(expectedFooterIconLinks.length);
    for (const { href, label } of expectedFooterIconLinks) {
      const exactLink = footer.locator(
        `[data-social-link][aria-label=${JSON.stringify(label)}]`,
      );

      await expect(exactLink).toHaveCount(1);
      await expect(exactLink).toHaveAttribute("href", href);
      await expect(exactLink).toHaveAttribute("target", "_blank");
      await expect(exactLink).toHaveAttribute("rel", /\bnoopener\b/);
      await expect(exactLink).toHaveAttribute("rel", /\bnoreferrer\b/);
      expect(
        await exactLink.evaluate((element) =>
          (element as HTMLElement).innerText.trim(),
        ),
        `${label} visible label`,
      ).toBe(label.includes("Substack") ? "Read on Substack" : "");
      const icon = exactLink.locator("svg");
      await expect(icon).toHaveCount(1);
      const iconBox = (await visibleBoxes(icon))[0];
      expect(
        iconBox?.width ?? 0,
        `${label} icon should be approximately 20-24px`,
      ).toBeGreaterThanOrEqual(19);
      expect(
        iconBox?.width ?? Number.POSITIVE_INFINITY,
        `${label} icon should be approximately 20-24px`,
      ).toBeLessThanOrEqual(25);
      expect(
        iconBox?.height ?? 0,
        `${label} icon should be approximately 20-24px`,
      ).toBeGreaterThanOrEqual(19);
      expect(
        iconBox?.height ?? Number.POSITIVE_INFINITY,
        `${label} icon should be approximately 20-24px`,
      ).toBeLessThanOrEqual(25);
      await expectTouchTargets(exactLink, label);
      await expectHorizontallyInViewport(page, exactLink, label);
      await exactLink.focus();
      await expect(exactLink).toBeFocused();
    }

    await assertNoPageOverflow(
      page,
      `footer social links at ${viewport.width}px`,
      testInfo,
    );
  });
}

test("contact page exposes only accessible social icons", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/contact", { waitUntil: "domcontentloaded" });

  const group = page.getByRole("group", {
    name: "Future Physicians public social channels",
  });
  const socialLinks = group.locator("[data-social-link]");
  await expect(socialLinks).toHaveCount(3);

  for (const { href, label } of expectedSocialLinks) {
    const exactLink = group.locator(
      `[data-social-link][aria-label=${JSON.stringify(label)}]`,
    );
    await expect(exactLink).toHaveAttribute("href", href);
    await expect(exactLink).toHaveAttribute("target", "_blank");
    await expect(exactLink).toHaveAttribute("rel", /\bnoopener\b/);
    await expect(exactLink).toHaveAttribute("rel", /\bnoreferrer\b/);
    expect(
      await exactLink.evaluate((element) => element.textContent?.trim()),
    ).toBe("");
    await expect(exactLink.locator("svg")).toHaveCount(1);
    await expectTouchTargets(exactLink, label);
    await expectHorizontallyInViewport(page, exactLink, label);
  }

  await assertNoPageOverflow(page, "contact social icon group", testInfo);
});

test("affected routes have no detectable Axe violations in active mobile states", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ height: 844, width: 390 });

  for (const route of affectedRoutes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await waitForStableLayout(page);

    if (route === "/") {
      await page.getByRole("button", { name: "List", exact: true }).tap();
      await page.getByRole("button", { name: "All figures" }).tap();
      await page.getByRole("button", { name: "Next program" }).tap();
    } else {
      await page
        .getByRole("button", {
          name: route === "/students" ? "Documents" : "Service",
          exact: true,
        })
        .tap();
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags([...accessibilityTags])
      .analyze();
    const summary = violations
      .map(
        (violation) =>
          `${violation.id}: ${violation.help} (${violation.nodes.length} nodes)`,
      )
      .join("\n");

    expect.soft(violations, `${route}\n${summary}`).toEqual([]);
    await assertNoPageOverflow(page, `${route} active Axe state`, testInfo);
  }
});
