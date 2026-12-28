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

test("Back restores the chapter idea that opened the directory", async ({
  page,
}) => {
  await page.goto("/chapters");
  const topics = page.getByRole("group", { name: "Chapter activities" });
  const service = topics.getByRole("button", { name: "Service" });
  const journal = page.locator("#gd-reader");
  await service.click();
  await journal.getByRole("link", { name: "Explore volunteer roles" }).click();
  await expect(page).toHaveURL(/\/opportunities\?type=VOLUNTEERING$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Find your next healthcare experience.",
  );

  await page.goBack();
  await expect(page).toHaveURL(/\/chapters$/);
  await expect(service).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Stop 2 · Service" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(journal.getByRole("heading")).toHaveText("Plan a supply drive.");
  await expect(journal.getByRole("link")).toHaveAttribute(
    "href",
    "/opportunities?type=VOLUNTEERING",
  );
});

test("direct listing links return to the directory without a missing row target", async ({
  page,
}) => {
  await page.goto("/opportunities?page=2");
  const item = page.locator('article[id^="listing-"] h3 a').first();
  test.skip(!(await item.count()), "A published listing is needed.");
  const canonicalPath = new URL((await item.getAttribute("href"))!, page.url())
    .pathname;
  await page.goto(canonicalPath);
  const browse = page.getByRole("link", {
    name: "Browse opportunities",
    exact: true,
  });
  await expect(browse).toHaveAttribute("href", "/opportunities");
  await browse.click();
  await expect(page).toHaveURL(/\/opportunities$/);
  await expect(
    page.getByRole("searchbox", { name: "Search opportunities" }),
  ).toBeVisible();
});

test("opening a directory result preserves the correct page and restores keyboard focus", async ({
  page,
}) => {
  for (const origin of [
    "/opportunities",
    "/opportunities?page=2",
    "/opportunities?sort=deadline",
  ]) {
    await page.goto(origin);
    const results = page.locator('article[id^="listing-"]');
    const row = results.last();
    test.skip(!(await row.count()), "A published listing is needed.");
    // Small catalogs clamp a request for page two to the only page.
    const pagination = page.getByRole("navigation", { name: "Pagination" });
    const second = origin.endsWith("?page=2");
    const singlePage = !(await pagination.count());
    if (singlePage) {
      await expect(page.locator("#directory-results-heading")).toHaveAttribute(
        "aria-label",
        new RegExp("^" + (await results.count()) + " verified opportunit"),
      );
    } else {
      await expect(pagination.locator('[aria-current="page"]')).toHaveText(
        second ? "2" : "1",
      );
    }
    const id = await row.getAttribute("id");
    const title = row.locator("h3 a");
    const href = new URL((await title.getAttribute("href"))!, page.url());
    const target =
      (second && singlePage ? "/opportunities" : origin) + "#" + id;
    await title.focus();
    await title.press("Enter");
    await expect(page).toHaveURL(href.href);
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveCount(1);
    const url = new URL((await canonical.getAttribute("href"))!);
    expect(url.pathname + url.search + url.hash).toEqual(href.pathname);
    const back = page.getByRole("link", {
      name: "Back to opportunities",
      exact: true,
    });
    await expect(back).toHaveAttribute("href", target);
    await back.press("Enter");
    await expect(page).toHaveURL(new URL(target, page.url()).href);
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport();
  }
});

test("narrow screens and enlarged text keep key controls and reading aids clear", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/share");
  const search = page.getByRole("button", { name: "Search", exact: true });
  await page.evaluate(() => document.fonts.ready);
  expect(
    await search.evaluate((node) => {
      const label = document.createRange();
      label.selectNodeContents(node);
      const lines = Array.from(label.getClientRects(), (rect) => rect.top);
      return new Set(lines).size;
    }),
  ).toBe(1);

  for (const [url, name] of [
    ["/resources/email-a-professor", "In this guide"],
    ["/privacy", "On this page"],
  ] as const) {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Resizing can wake the footer's lazy illustration just before navigating.
    // Finish and check that request instead of interrupting it in WebKit.
    const illustration = page.locator('footer img[src$="postbox-sm.webp"]');
    await illustration.scrollIntoViewIfNeeded();
    await illustration.evaluate((image: HTMLImageElement) => image.decode());
    await page.goto(url);
    const contents = page.getByRole("navigation", { name, exact: true });
    await expect(contents.locator("summary")).toBeHidden();
    await expect(contents.locator("a").first()).toBeVisible();
    // Enlarge the type independently of the CSS viewport.
    await page.evaluate(async () => {
      const sheet = document.styleSheets[0];
      sheet.insertRule(
        ":root{font-size:32px!important}",
        sheet.cssRules.length,
      );
      await document.fonts.ready;
    });
    await expect(contents.locator("summary")).toBeVisible();
    for (const width of [1024, 360, 359, 320]) {
      await page.setViewportSize({ width, height: 780 });
      await expectNoHorizontalOverflow(page);
    }
    await page.evaluate(() => window.scrollTo(0, 1260));
    const track = contents.locator(":scope > div[aria-hidden=true]");
    await expect
      .poll(() =>
        track.evaluate((bar) => {
          const mast = document.querySelector(".fp-mast")!;
          return Math.abs(
            bar.getBoundingClientRect().top -
              mast.getBoundingClientRect().bottom,
          );
        }),
      )
      .toBeLessThanOrEqual(1);
  }
});

test("enlarged navigation collapses before it crowds the account links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/students");
  const mast = page.locator(".fp-mast");
  const nav = mast.getByRole("navigation", { name: "Primary navigation" });
  const menu = mast.locator(".fp-tools > button");
  await expect(nav).toBeVisible();
  await expect(menu).toBeHidden();
  await page.evaluate(() => {
    const sheet = document.styleSheets[0];
    sheet.insertRule(":root{font-size:24px!important}", sheet.cssRules.length);
  });
  await expect(menu).toBeVisible();
  await expect(nav).toBeHidden();
  await expectNoHorizontalOverflow(page);
});

for (const path of ["/resources", "/explore/research"]) {
  test(`directory links fit a narrow screen with doubled text on ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main li a").first()).toBeVisible();
    await page.evaluate(async () => {
      const sheet = document.styleSheets[0];
      sheet.insertRule(
        ":root{font-size:32px!important}",
        sheet.cssRules.length,
      );
      await document.fonts.ready;
    });
    await expectNoHorizontalOverflow(page);
  });
}

test("wrapped headings keep spoken word boundaries around emphasis", async ({
  page,
}) => {
  for (const [path, label] of [
    ["/students", "One profile for your applications."],
    ["/partners", "Manage your program."],
    ["/programs", "How would you like to learn?"],
    ["/resources", "Student field guides"],
    ["/support", "Write to our fundraising team."],
    ["/sponsors", "What happens when students get the microphone?"],
    ["/about", "We help students find their way into healthcare."],
  ] as const) {
    await page.goto(path);
    const heading = page.getByRole("heading", { name: label, exact: true });
    await expect(heading).toHaveText(label);
    await expect(heading).toHaveAttribute("aria-label", label);
    await expect(heading.locator("em")).toHaveCount(1);
  }
});

test("a moved result offers a safe route back without changing the search", async ({
  page,
}) => {
  // Model an intervening publication with two real, non-overlapping result
  // pages. Neither the catalog nor the rendered response is mutated.
  await page.goto("/opportunities?page=2&sort=deadline");
  const second = page.locator('article[id^="listing-"]');
  test.skip(
    !(await page
      .locator('[aria-current="page"]')
      .filter({ hasText: /^2$/ })
      .count()),
    "Two pages of published listings are needed.",
  );
  const row = second.first();
  const anchor = await row.getAttribute("id");
  const link = row.locator("h3 a");
  const detail = new URL((await link.getAttribute("href"))!, page.url());
  const title = (await link.innerText()).trim();
  const staleUrl = "/opportunities?sort=deadline#" + anchor;
  await page.goto(staleUrl);
  const fallback = page.getByRole("link", {
    name: "Check listing",
    exact: true,
  });
  await expect(fallback).toBeFocused();
  await expect(fallback).toBeInViewport();
  const reopened = detail.pathname + "?sort=deadline";
  await expect(fallback).toHaveAttribute("href", reopened);
  await expect(fallback).toHaveAccessibleDescription(
    "This listing isn’t on this page.",
  );
  await expectNoHorizontalOverflow(page);
  await fallback.press("Enter");
  await expect(page).toHaveURL(new URL(reopened, page.url()).href);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);

  const back = page.getByRole("link", {
    name: "Back to opportunities",
    exact: true,
  });
  await expect(back).toHaveAttribute("href", staleUrl);
  await back.click();
  await expect(fallback).toBeFocused();
  await expect(page).toHaveURL(/sort=deadline#listing-/);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/\/opportunities\?sort=deadline$/);
  await expect(fallback).toHaveCount(0);
});

test("a directory fragment cannot turn into an arbitrary link", async ({
  page,
}) => {
  const check = page.getByRole("link", { name: "Check listing", exact: true });
  await page.goto("/opportunities#listing-moved-for-test");
  await expect(check).toHaveAttribute(
    "href",
    "/opportunities/moved-for-test?page=1",
  );
  await page.goto("/opportunities#listing-..%2Fcontact");
  await expect(check).toHaveCount(0);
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

test("keyboard activation keeps chapter controls visible in a short viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/chapters");
  await page.evaluate(() => document.fonts.ready);
  const stops = page
    .getByRole("group", { name: "Explore the chapter model" })
    .getByRole("button");
  await stops.first().focus();
  await page.keyboard.press("End");
  const workshop = stops.last();
  await expect(workshop).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#gd-reader").getByRole("heading")).toHaveText(
    "Practice an application.",
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(workshop).toBeFocused();
  // WebKit rounds the transformed hotspot to device pixels when computing
  // intersection ratios. Check each edge to within a single CSS pixel.
  const mast = await page.getByRole("banner").boundingBox();
  const bounds = await workshop.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(mast!.y + mast!.height - 1);
  expect(bounds!.x).toBeGreaterThanOrEqual(-1);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(361);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(641);
});

test("application choices keep a readable label column beside responsive art", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/students");
  const methods = page.getByRole("group", { name: "Application method" });
  const choices = methods.getByRole("button");
  await expect(choices).toHaveCount(3);
  await methods.scrollIntoViewIfNeeded();
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    await expect
      .poll(() =>
        choices.evaluateAll((nodes) =>
          nodes.every((node) => {
            const label = node.querySelector("span:not([aria-hidden])");
            const image = node.querySelector("img");
            const box = label?.getBoundingClientRect();
            return (
              !!box &&
              !!image &&
              image.naturalWidth > 0 &&
              box.width > 120 &&
              box.height < 55 &&
              box.left >= image.getBoundingClientRect().right
            );
          }),
        ),
      )
      .toBe(true);
  }
});

test("Back returns to the reading position inside a homepage section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/#program-event");
  const link = page.locator(
    '.program-story:not([hidden]) a[href="/events/global-healthcare-seminar-2025"]',
  );
  await expect(link).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const at = await link.evaluate((element) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
    return window.scrollY;
  });
  await link.click();
  await expect(page).toHaveURL(/\/events\/global-healthcare-seminar-2025$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/#program-event$/);
  await expect(link).toBeVisible();
  await expect
    .poll(async () =>
      Math.abs(at - (await page.evaluate(() => window.scrollY))),
    )
    .toBeLessThan(12);
  await expect(link).toBeInViewport();
});
