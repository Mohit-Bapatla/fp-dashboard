import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const publicRoutes = [
  "/",
  "/opportunities",
  "/students",
  "/programs",
  "/partners",
  "/events",
  "/events/global-healthcare-seminar-2025",
  "/chapters",
  "/about",
  "/impact",
  "/support",
  "/faq",
  "/contact",
  "/accessibility",
  "/data-deletion",
  "/privacy",
  "/terms",
  ...(process.env.E2E_CLERK_AVAILABLE === "true"
    ? (["/sign-in", "/sign-up"] as const)
    : []),
] as const;

async function expectCampusEntry(page: Page) {
  // The approved homepage transitions from browser defaults when CSS arrives.
  // Fonts can be ready before the intro and the two color transitions finish.
  await expect(page.locator('.gate[href="/opportunities"]')).toHaveCSS(
    "transform",
    "none",
  );
  for (const control of [
    page.locator('button[data-mode="map"][aria-pressed="true"]'),
    page.locator('.button[href="/opportunities"]'),
  ]) {
    await expect(control).toHaveCSS("background-color", "rgb(12, 89, 64)");
    await expect(control).toHaveCSS("color", "rgb(255, 255, 255)");
  }
}

test("public routes have no detectable WCAG A/AA axe violations", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const route of publicRoutes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);

    if (route === "/") await expectCampusEntry(page);

    if (route === "/sign-in" || route === "/sign-up") {
      await expect(page.getByLabel("Email address")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    }

    const axe = new AxeBuilder({ page }).withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
    ]);

    if (route === "/events/global-healthcare-seminar-2025") {
      // Exercise the consent boundary without contacting a video provider.
      await page.route("https://www.youtube-nocookie.com/embed/**", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: "<title>Video</title>",
        }),
      );
      await expect(page.locator("iframe")).toHaveCount(0);
      await page
        .getByRole("button", { name: "Load the YouTube player" })
        .click();
      const youtubeEmbed = page.locator(
        'iframe[src*="youtube-nocookie.com/embed/"]',
      );
      await expect(youtubeEmbed).toHaveAttribute("title", /\S/);
      // YouTube currently injects an aria-label on a roleless div inside its
      // cross-origin player. Verify our iframe title above, then exclude only
      // that vendor-owned subtree instead of suppressing the ARIA rule.
      axe.exclude('iframe[src*="youtube-nocookie.com/embed/"]');
    }

    const { violations } = await axe.analyze();
    const summary = violations
      .map(
        (violation) =>
          `${violation.id}: ${violation.help} (${violation.nodes.length} nodes)`,
      )
      .join("\n");

    expect.soft(violations, `${route}\n${summary}`).toEqual([]);
  }
});

test("visible labels are part of the accessible names for speech input", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const rule = "label-content-name-mismatch";
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/support", "/share"]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      if (route === "/") await expectCampusEntry(page);
      // This rule is experimental and off by default even in the WCAG tag scan.
      const { violations, passes } = await new AxeBuilder({ page })
        .options({
          runOnly: { type: "rule", values: [rule] },
          rules: { [rule]: { enabled: true } },
        })
        .analyze();
      const where = `${route} at ${width}px`;
      expect
        .soft(
          violations.flatMap((item) => item.nodes.map((node) => node.target)),
          where,
        )
        .toEqual([]);
      expect(
        passes.some((item) => item.id === rule),
        where,
      ).toBe(true);

      if (route === "/" && width === 1440) {
        const markers = page
          .getByRole("group", { name: "Explore impact by topic" })
          .getByRole("link");
        await expect(markers).toHaveCount(4);
        for (const marker of await markers.all()) {
          await marker.focus();
          await expect(marker).toHaveAttribute("aria-current", "true");
          const visible = (await marker.innerText())
            .replace(/\s+/g, " ")
            .trim();
          expect(visible.length).toBeGreaterThan(0);
          expect(await marker.getAttribute("aria-label")).toContain(visible);
        }
      }
      if (route === "/share") {
        const address = page.locator("#print-sheet a").first();
        const target = new URL("/opportunities", page.url()).href;
        await expect(address).toHaveText(target);
        await expect(address).toHaveAccessibleName(
          "Open the opportunity directory · " + target,
        );
      }
    }
  }
});

test("opportunity search has a specific accessible name and announces results", async ({
  page,
}) => {
  await page.goto("/opportunities", { waitUntil: "domcontentloaded" });

  const unavailableHeading = page.getByRole("heading", {
    level: 1,
    name: "Opportunities are temporarily unavailable.",
  });
  const toolbar = page.getByRole("search");
  const search = toolbar.getByRole("searchbox", {
    name: "Search opportunities",
    exact: true,
  });
  await expect(search.or(unavailableHeading)).toBeVisible();
  test.skip(
    await unavailableHeading.isVisible(),
    "The directory is unavailable.",
  );

  await expect(search).toHaveAccessibleDescription(
    "Search by title, host organization, or keyword.",
  );
  await expect(
    toolbar.getByRole("button", { name: "Search", exact: true }),
  ).toBeVisible();
  const results = page.getByRole("region", {
    name: /^\d+ verified opportunit(?:y|ies)$/,
  });
  const announcement = results.getByRole("status");
  await expect(announcement).toHaveText(/^\d+ opportunit(?:y|ies) found\.$/);

  await search.fill("clinic");
  await search.press("Enter");
  const remove = results.getByRole("button", {
    name: "Remove Search filter, clinic",
  });
  await expect(remove).toBeVisible();
  await expect(announcement).toHaveText(/^\d+ opportunit(?:y|ies) found\.$/);
  await remove.click();
  await expect(search).toHaveValue("");
  await expect(remove).toHaveCount(0);
});

test("opportunity card details keep valid definition-list semantics", async ({
  page,
}) => {
  await page.goto("/opportunities", { waitUntil: "domcontentloaded" });

  const detailLists = page.locator("article dl");
  const unavailableHeading = page.getByRole("heading", {
    level: 1,
    name: "Opportunities are temporarily unavailable.",
  });
  const emptyHeading = page.getByRole("heading", {
    level: 3,
    name: "No public listings are open right now",
  });
  await expect(
    detailLists.first().or(unavailableHeading).or(emptyHeading),
  ).toBeVisible();
  const detailListCount = await detailLists.count();
  if (detailListCount === 0) {
    await expect(unavailableHeading.or(emptyHeading)).toBeVisible();
    test.skip(
      true,
      "Opportunity-card semantics are data-gated when no public listings are open.",
    );
  }

  const { violations } = await new AxeBuilder({ page })
    .include("article dl")
    .withRules(["definition-list", "dlitem"])
    .analyze();

  expect(violations).toEqual([]);
});

test("keyboard focus stays below sticky search and names the listing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/opportunities");
  const article = page.locator('article[id^="listing-"]').first();
  const empty = page.getByRole("heading", {
    name: /No public listings are open right now|Opportunities are temporarily unavailable/,
  });
  await expect(article.or(empty)).toBeVisible();
  test.skip(await empty.isVisible(), "A visible listing is required.");
  const title = (await article.getByRole("heading", { level: 3 }).innerText())
    .trim()
    .replace(/\s+/g, " ");
  await expect(article).toHaveAccessibleName(title);
  await expect(
    article.getByRole("link", { name: /^View details/ }),
  ).toHaveAccessibleName(`View details for ${title}`);
  await expect(
    article.getByRole("link", { name: /^Sign in to save/ }),
  ).toHaveAccessibleName(`Sign in to save ${title}`);

  const actions = page.locator("#directory-results article :is(a,button)");
  const stops = Math.min(await actions.count(), 20);
  const search = page.getByRole("search");
  await actions.first().focus();
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let i = 1; i < stops; i++) {
      await page.keyboard.press(key);
      const active = actions.nth(key === "Tab" ? i : stops - i - 1);
      await expect(active).toBeFocused();
      const bar = await search.boundingBox();
      const link = await active.boundingBox();
      expect(link!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height - 1);
    }
  }
});
