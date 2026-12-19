import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const mobileViewports = [
  { height: 700, width: 320 },
  { height: 740, width: 360 },
  { height: 667, width: 375 },
  { height: 844, width: 390 },
  { height: 852, width: 393 },
  { height: 932, width: 430 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));

  expect(dimensions.scrollWidth).toBeLessThanOrEqual(
    dimensions.clientWidth + 1,
  );
}

for (const viewport of mobileViewports) {
  test(`homepage CTA remains visible and bounded at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    const heading = page.getByRole("heading", {
      level: 1,
      name: "From classroom to clinic.",
    });
    const primaryCta = page.getByRole("link", {
      name: "Explore the campus",
      exact: true,
    });

    await expect(heading).toBeVisible();
    await expect(primaryCta).toBeVisible();
    const ctaBox = await primaryCta.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(
      (ctaBox?.y ?? Number.POSITIVE_INFINITY) + (ctaBox?.height ?? 0),
    ).toBeLessThanOrEqual(viewport.height + 1);
    await expectNoHorizontalOverflow(page);
  });
}

test("homepage remains bounded in mobile landscape orientation", async ({
  page,
}) => {
  await page.setViewportSize({ height: 390, width: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "From classroom to clinic.",
    }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("anonymous opportunity navigation survives back and forward history", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/");
  await page.locator("header.fp-mast .fp-browse").click();

  await expect(page).toHaveURL(/\/opportunities$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Find your next healthcare experience.",
    }),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "From classroom to clinic.",
    }),
  ).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/\/opportunities$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Find your next healthcare experience.",
    }),
  ).toBeVisible();
});

test("opportunity filters stay synchronized with browser history", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/opportunities?q=history-one");

  const search = page.getByRole("searchbox", { name: "Search opportunities" });
  const filters = page.getByRole("button", { name: /^Filters/ });
  const sheet = page.getByRole("dialog", { name: "Search and filters" });
  await expect(search).toHaveValue("history-one");
  await filters.click();
  await expect(sheet).toBeVisible();
  const sheetSearch = sheet.getByRole("searchbox");
  await expect(sheetSearch).toHaveValue("history-one");
  await sheetSearch.fill("history-two");
  await sheet.getByLabel("Opportunity type").selectOption("RESEARCH");
  await sheet.getByRole("button", { name: "Apply filters" }).click();

  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/q=history-two.*type=RESEARCH/);
  await expect(search).toHaveValue("history-two");
  await page.goBack();
  await expect(page).toHaveURL(/q=history-one/);
  await expect(search).toHaveValue("history-one");
  await filters.click();
  await expect(sheetSearch).toHaveValue("history-one");
  await expect(sheet.getByLabel("Opportunity type")).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(filters).toBeFocused();
  await page.goForward();
  await expect(search).toHaveValue("history-two");
  await filters.click();
  await expect(sheet.getByLabel("Opportunity type")).toHaveValue("RESEARCH");
});

test("direct scene fragments line up below the masthead after hydration", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [fragment, scene, title] of [
    ["impact-funding", "impact", "Youth-intern wage funding"],
    ["program-interns", "programs", "Youth internships"],
    ["campus-lab", "campus", "Research programs"],
  ]) {
    const section = page.locator("#" + scene);
    await page.goto("/#" + fragment);
    for (const visit of ["initial", "refresh"]) {
      if (visit === "refresh") await page.reload();
      await expect(section.getByRole("heading", { level: 3 })).toHaveText(
        title,
      );
      await page.evaluate(() => document.fonts.ready);
      await expect(section.getByRole("heading", { level: 2 })).toBeInViewport({
        ratio: 1,
      });
      await expect
        .poll(async () => (await section.boundingBox())!.y)
        .toBeGreaterThanOrEqual(60);
    }
  }
});

test("a small-screen chapter tap keeps the intended topic after scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/chapters");
  const stop = page.getByRole("button", { name: "Stop 2 · Service" });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await stop.tap();
  else await stop.click();
  await expect(
    page.getByRole("heading", { name: "Plan a supply drive." }),
  ).toBeInViewport();
  await expect(stop).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Service", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
