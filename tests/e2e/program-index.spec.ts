import { expect, test } from "./fixtures";

const sections = ["directory", "chapters", "event", "interns"];

for (const width of [320, 1440]) {
  test(
    "program anchors, back and forward keep the right destination at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 900 });
      await page.goto("/programs");
      const index = page.getByRole("navigation", { name: "Jump to a program" });
      const check = async (id: string, href: string) => {
        for (const section of sections) {
          await expect(page.locator("#" + section + " h2")).toBeVisible();
          await expect(page.locator("#" + section + " p").last()).toBeVisible();
        }
        const panel = page.locator("#" + id);
        await expect(panel).toBeVisible();
        await expect(
          panel.locator('a[href="' + href + '"]').first(),
        ).toBeVisible();
        await expect(
          index.locator('[aria-current="location"]'),
        ).toHaveAttribute("href", "#" + id);
      };
      await check("directory", "/opportunities");
      await index.locator('[href="#chapters"]').click();
      await check("chapters", "/chapters");
      await index.locator('[href="#event"]').press("Enter");
      await check("event", "/events/global-healthcare-seminar-2025");
      await expect(page.locator("#event")).toBeFocused();
      await expect(page.locator("#event")).toHaveCSS("outline-style", "none");
      await expect(page.locator("#event h2")).toHaveCSS(
        "text-decoration-line",
        "underline",
      );
      await page.goBack();
      await check("chapters", "/chapters");
      await page.goForward();
      await check("event", "/events/global-healthcare-seminar-2025");
      await index.locator('[href="#interns"]').click();
      await expect(page.locator("#interns")).toContainText(
        "Applications closed",
      );
      await expect(
        page.getByRole("link", { name: "Other internships" }),
      ).toHaveAttribute("href", "/opportunities?type=INTERNSHIP");
    },
  );
}

test("illustrated program shortcuts respond without navigating or hiding any other program", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/programs");
  const menu = page.getByRole("navigation", { name: "Jump to a program" });
  const current = menu.locator('[aria-current="location"]');
  await expect(current).toHaveAttribute("href", "#directory");
  for (const section of sections) {
    const choice = menu.locator('a[href="#' + section + '"]');
    const illustration = choice.locator("img");
    await choice.hover();
    await expect(illustration).not.toHaveCSS("transform", "none");
    await expect(current).toHaveAttribute("href", "#directory");
    await expect(page).toHaveURL(/\/programs$/);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(menu.locator("img").last()).toHaveCSS("transform", "none");
});

test("the seminar panel has a usable link without script", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    const failures: string[] = [];
    page.on("requestfailed", (request) => {
      // Chromium rejects Next's preloaded scripts when scripting is disabled.
      if (
        request.resourceType() === "script" &&
        request.failure()?.errorText === "csp" &&
        new URL(request.url()).pathname.startsWith("/_next/static/")
      )
        return;
      failures.push(request.url());
    });
    page.on("response", (response) => {
      if (response.status() >= 400) failures.push(response.url());
    });
    const response = await page.goto("/programs#event");
    expect(response?.status()).toBe(200);
    for (const section of sections) {
      await expect(page.locator("#" + section + " h2")).toBeVisible();
      await expect(page.locator("#" + section + " a").first()).toBeVisible();
    }
    await expect(page.locator("#event")).toBeVisible();
    await expect(
      page.locator('#event a[href="/events/global-healthcare-seminar-2025"]'),
    ).toBeVisible();
    await page.locator('nav a[href="#chapters"]').click();
    await expect(page.locator('#chapters a[href="/chapters"]')).toBeVisible();
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
});

test("the recording loads only on request, closes and restores focus", async ({
  page,
}) => {
  let requests = 0;
  await page.route("https://www.youtube-nocookie.com/**", async (route) => {
    requests++;
    await route.fulfill({
      contentType: "text/html",
      body: "<title>Offline player boundary</title>",
    });
  });
  await page.goto("/events/global-healthcare-seminar-2025");
  const load = page.getByRole("button", { name: "Load the YouTube player" });
  await expect(load).toBeEnabled();
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(requests).toBe(0);
  await load.press("Enter");
  await expect.poll(() => requests).toBe(1);
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
  );
  await page.getByRole("button", { name: "Close player" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(load).toBeFocused();
});
