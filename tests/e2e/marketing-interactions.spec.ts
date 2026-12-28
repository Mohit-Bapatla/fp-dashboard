import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const faqQuestion = "Is Future Physicians free for students?";
const homepageViewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 700 },
] as const;

function isClerkBootstrapRequest(url: URL) {
  return (
    url.hostname.endsWith(".clerk.accounts.dev") &&
    ["/v1/dev_browser", "/v1/environment"].includes(url.pathname)
  );
}

function trackUnexpectedMutationRequests(page: Page) {
  const mutationRequests: string[] = [];

  page.on("request", (request) => {
    const url = new URL(request.url());

    if (request.method() !== "GET" && !isClerkBootstrapRequest(url)) {
      mutationRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  return mutationRequests;
}

test("FAQ accordion exposes state, keyboard operation, and answer transition", async ({
  page,
}) => {
  await page.goto("/faq");

  const trigger = page.getByRole("button", { name: faqQuestion });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toBeFocused();

  const panelId = await trigger.getAttribute("aria-controls");
  expect(panelId).toBeTruthy();
  const panel = page.locator(`[id=${JSON.stringify(panelId)}]`);
  await expect(panel).toBeVisible();

  const transition = await panel.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      duration: styles.transitionDuration,
      property: styles.transitionProperty,
    };
  });
  expect(transition.property).toContain("height");
  expect(transition.property).toContain("opacity");
  expect(transition.duration).toContain("0.24s");

  await page.keyboard.press("Space");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("FAQ content is immediately readable with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/faq");

  const trigger = page.getByRole("button", { name: faqQuestion });
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const panelId = await trigger.getAttribute("aria-controls");
  expect(panelId).toBeTruthy();
  const panel = page.locator(`[id=${JSON.stringify(panelId)}]`);
  await expect(panel).toBeVisible();
  await expect(
    panel.getByText(
      /Creating a student profile and using the FP Dashboard is free/i,
    ),
  ).toBeVisible();

  const maximumTransitionMs = await panel.evaluate((element) =>
    getComputedStyle(element)
      .transitionDuration.split(",")
      .map((duration) => duration.trim())
      .map((duration) =>
        duration.endsWith("ms")
          ? Number.parseFloat(duration)
          : Number.parseFloat(duration) * 1000,
      )
      .reduce((maximum, duration) => Math.max(maximum, duration), 0),
  );
  expect(maximumTransitionMs).toBeLessThanOrEqual(1);
});

test("FAQ search announces matches, recovers after no results and returns focus", async ({
  page,
}) => {
  await page.goto("/faq");
  const search = page.getByRole("searchbox", {
    name: "Find a question or answer",
  });
  const results = page.getByRole("status");
  await search.fill("waitlisted");
  await expect(results).toHaveText("1 matching question");
  await expect(
    page.getByRole("button", { name: "What does waitlisted mean?" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: faqQuestion })).toHaveCount(0);
  await search.fill("not-a-question-xyz");
  await expect(results).toContainText("No matching questions");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("button", { name: faqQuestion })).toBeVisible();
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`campus map supports keyboard, list, history and reload (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const mutations = trackUnexpectedMutationRequests(page);
    await page.goto("/");
    await page.getByRole("link", { name: "Explore the campus" }).click();
    await expect(page).toHaveURL(/\/#campus$/);
    await expect(page.locator("#campus-title")).toBeFocused();
    const map = page.getByRole("group", { name: "Campus buildings" });
    const school = map.getByRole("link", { name: /^School/ });
    const lab = map.getByRole("link", { name: /^Lab/ });
    await school.focus();
    await school.press("ArrowDown");
    await expect(lab).toBeFocused();
    await expect(lab).toHaveAttribute("aria-current", "true");
    const destination = page.locator("#destination");
    await expect(destination.getByRole("heading")).toHaveText(
      "Research programs",
    );
    const list = page.getByRole("group", {
      name: "Campus locations in list view",
    });
    await page.getByRole("button", { name: "List", exact: true }).click();
    await expect(map).toBeHidden();
    await expect(list.getByRole("link", { name: /Lab/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await page.reload();
    await expect(list).toBeVisible();
    await expect(destination.getByRole("heading")).toHaveText(
      "Research programs",
    );
    await destination.getByRole("link", { name: /Discover research/ }).click();
    await expect(page).toHaveURL(/\/opportunities\?type=RESEARCH$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/#campus$/);
    await expect(list).toBeVisible();
    await page.getByRole("button", { name: "Map", exact: true }).click();
    await expect(map).toBeVisible();
    await page.getByRole("button", { name: "Next campus location" }).click();
    await expect(destination.getByRole("heading")).toHaveText("Volunteering");
    await page
      .getByRole("button", { name: "Previous campus location" })
      .click();
    await expect(destination.getByRole("heading")).toHaveText(
      "Research programs",
    );
    expect(mutations).toEqual([]);
  });
}

test("shared program and impact links select the matching scene", async ({
  page,
}) => {
  await page.goto("/#program-event");
  const programs = page.locator("#programs");
  const story = programs.locator("#program-info");
  await expect(story.getByRole("heading")).toHaveText(
    "Global Healthcare Seminar",
  );
  await expect(story.getByRole("link")).toHaveAttribute(
    "href",
    "/events/global-healthcare-seminar-2025",
  );
  await programs.getByRole("button", { name: "Next program" }).click();
  await expect(story.getByRole("heading")).toHaveText("Youth internships");
  await programs.getByRole("button", { name: /Directory/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(story.getByRole("heading")).toHaveText("School chapters");
  await page.goto("/#impact-funding");
  const impact = page.locator("#impact");
  await expect(impact.getByRole("heading", { level: 3 })).toHaveText(
    "Youth-intern wage funding",
  );
  await impact.getByRole("button", { name: "All figures" }).click();
  await expect(impact.getByRole("heading", { level: 3 })).toHaveCount(4);
  await impact.getByRole("button", { name: "Show mural" }).click();
  await expect(impact.getByRole("heading", { level: 3 })).toHaveCount(1);
});

test("chapter hotspots keep the journal stable, synchronized and keyboard accessible", async ({
  page,
}) => {
  await page.goto("/chapters");
  await page.evaluate(() => document.fonts.ready);
  const model = page.getByRole("group", { name: "Explore the chapter model" });
  const topics = page.getByRole("group", { name: "Chapter activities" });
  const journal = page.locator("#gd-reader");
  const initial = await journal.boundingBox();
  await model.getByRole("button").first().focus();
  for (const [index, [label, title]] of [
    ["Research", "Find a lab together."],
    ["Service", "Plan a supply drive."],
    ["Speakers", "Ask about a day in medicine."],
    ["Workshop", "Practice an application."],
  ].entries()) {
    if (index) await page.keyboard.press("ArrowRight");
    const stop = model.getByRole("button").nth(index);
    await expect(stop).toBeFocused();
    await expect(stop).toHaveAttribute("aria-pressed", "true");
    await expect(topics.getByRole("button", { name: label })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(journal.getByRole("heading")).toHaveText(title);
    await expect(journal.getByRole("link")).toHaveCount(1);
    await expect(journal.locator("[inert]")).toHaveCount(3);
    const bounds = await journal.boundingBox();
    expect(bounds!.height).toBeCloseTo(initial!.height, 0);
    expect(bounds!.width).toBeCloseTo(initial!.width, 0);
  }
  await topics.getByRole("button", { name: "Research" }).click();
  await expect(model.getByRole("button").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("End");
  await expect(journal.getByRole("heading")).toHaveText(
    "Practice an application.",
  );
});

test("student and partner guides expose the next action without writing to an account", async ({
  page,
}) => {
  const mutations = trackUnexpectedMutationRequests(page);
  await page.goto("/students");
  await page.getByRole("button", { name: "FP introduction" }).click();
  await expect(page.locator("#method-note [data-shown=true]")).toContainText(
    /Request an introduction/i,
  );
  await page.getByRole("button", { name: "Documents" }).click();
  await expect(page.locator("#kit-guide [data-shown=true]")).toContainText(
    /resume|résumé|document/i,
  );
  await expect(
    page.getByRole("link", { name: "Create Free Profile" }).first(),
  ).toHaveAttribute(
    "href",
    "/sign-up?redirect_url=%2Fdashboard%2Fstudent%2Fonboarding",
  );
  await page.goto("/partners");
  await page.getByRole("button", { name: "Clinical", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("button", { name: "Research", exact: true }),
  ).toBeFocused();
  await expect(page.locator("#host-example [data-shown=true]")).toContainText(
    /research/i,
  );
  await page.getByRole("button", { name: "Service", exact: true }).click();
  await expect(page.locator("#host-example [data-shown=true]")).toContainText(
    /service/i,
  );
  await expect(
    page.getByRole("link", { name: "Partner sign in" }),
  ).toHaveAttribute("href", "/sign-in?redirect_url=%2Fdashboard%2Fpartner");
  expect(mutations).toEqual([]);
});

test("sponsorship drafts match the selected contribution and donations lead to HCB", async ({
  page,
}) => {
  const mutations = trackUnexpectedMutationRequests(page);
  await page.goto("/support");
  const draft = page.locator('#ways-to-help a[href^="mailto:fundraising"]');
  const links = new Set<string>();
  for (const label of ["Grant", "Sponsorship", "In-kind gift"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    const target = new URL((await draft.getAttribute("href"))!);
    expect(target.pathname).toBe("fundraising@futurephysicians.org");
    expect(target.searchParams.get("body")).toBeTruthy();
    links.add(target.searchParams.get("subject")!);
  }
  expect(links.size).toBe(3);
  for (const name of ["Donate via HCB", "Open the donation page"]) {
    await expect(page.getByRole("link", { name })).toHaveAttribute(
      "href",
      "https://hcb.hackclub.com/donations/start/future-physicians",
    );
  }
  expect(mutations).toEqual([]);
});

test("a failed interior illustration preserves the layout and next action", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const hero = page.locator('main img[src="/model/garden/greenhouse.webp"]');
  await page.goto("/support");
  await hero.evaluate((image: HTMLImageElement) => image.decode());
  const original = await hero.boundingBox();
  expect(original).not.toBeNull();

  // Exercise an undecodable response. Real requests, status codes and
  // console errors are still monitored by the ordinary runtime fixture.
  await page.route("**/model/*/greenhouse*.*", (route) =>
    route.fulfill({ contentType: "image/webp", body: "partial image" }),
  );
  await page.reload();
  await expect(hero).toHaveAttribute("data-art-unavailable", "");
  await expect(hero).toHaveCSS("content", /data:image\/svg/);
  const fallback = await hero.boundingBox();
  expect(fallback).not.toBeNull();
  expect(Math.abs(original!.height - fallback!.height)).toBeLessThan(2);
  await expect(
    page.getByRole("heading", { name: "Total revenue" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Discuss sponsorship" }).first(),
  ).toHaveAttribute("href", "/contact#fundraising");

  await page.unroute("**/model/*/greenhouse*.*");
  await page.setViewportSize({ width: 1024, height: 844 });
  await expect(hero).not.toHaveAttribute("data-art-unavailable", "");
  await hero.evaluate((image: HTMLImageElement) => image.decode());
});

test("homepage content and links are usable without client JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "From classroom to clinic.",
    );
    await expect(page.locator(".gate")).toHaveCount(3);
    for (const section of ["#campus", "#impact", "#programs"]) {
      await expect(
        page.locator(section).getByRole("heading", { level: 3 }),
      ).toHaveCount(4);
    }
    const directory = page.locator('.gate[href="/opportunities"]');
    // CSS still runs without client JavaScript. Verify the entrance finishes
    // before asking the browser to click a link that was moving on load.
    await expect(directory).toHaveCSS("transform", "none");
    await directory.click();
    await expect(page).toHaveURL(/\/opportunities$/);
    await page.goto("/chapters");
    await expect(page.locator("#gd-reader").getByRole("heading")).toHaveCount(
      4,
    );
    await page.goto("/faq");
    await page.locator("summary").filter({ hasText: faqQuestion }).click();
    await expect(
      page.getByText(
        /Creating a student profile and using the FP Dashboard is free/,
      ),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("homepage interactions avoid document-level horizontal overflow at target widths", async ({
  page,
}) => {
  await page.goto("/");
  for (const viewport of homepageViewports) {
    await page.setViewportSize(viewport);
    for (const name of [
      "List",
      "Map",
      "All figures",
      "Show mural",
      "Next program",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(1);
    }
  }
});

test("public navigation keeps its masthead, theme and intrinsically sized logo as routes change", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/opportunities");
  await expect(page.locator('link[href$="/campus.css"]')).toHaveCount(0);
  const mast = page.locator("header.fp-mast");
  const initial = await mast.elementHandle();
  const docs: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "document" && r.frame() === page.mainFrame())
      docs.push(new URL(r.url()).pathname);
  });
  const logo = mast.locator(".fp-wordmark svg");
  await expect(logo).toHaveAttribute("width", "34");
  await expect(logo).toHaveAttribute("height", "33");
  await expect(logo).toHaveAttribute("fill", "#0c5940");
  await expect(logo.locator("image")).toHaveAttribute("href", "/mark.svg");
  for (const route of [
    "/chapters",
    "/students",
    "/opportunities",
    "/support",
    "/about",
  ]) {
    await mast.locator(`a[href="${route}"]:visible`).first().click();
    await page.waitForURL(`**${route}`);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await initial!.evaluate((el) => el.isConnected)).toBe(true);
    const box = await logo.boundingBox();
    expect(box!.width).toBeGreaterThan(20);
    expect(box!.width).toBeLessThan(45);
    await expect(logo.locator("image")).toHaveAttribute("href", "/mark.svg");
  }
  expect(docs).toEqual([]);
});
