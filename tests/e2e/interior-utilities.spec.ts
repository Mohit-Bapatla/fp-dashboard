import { expect, test } from "./fixtures";

for (const width of [320, 1280]) {
  test("policy index and section navigation at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const route of [
      "/privacy",
      "/terms",
      "/accessibility",
      "/data-deletion",
    ]) {
      await page.goto(route);
      const main = page.getByRole("main");
      const contents = main.getByRole("navigation", { name: "On this page" });
      const sections = main.locator("article > section");
      await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        main.getByRole("complementary", { name: "Publication note" }),
      ).toBeVisible();
      if (width === 320) await contents.locator("summary").press("Enter");
      const links = contents.locator("a:visible");
      await expect(links).toHaveCount(await sections.count());
      const target = await links.last().getAttribute("href");
      expect(target).toMatch(/^#[a-z0-9-]+$/);
      await links.last().press("Enter");
      await expect(page).toHaveURL(new RegExp(target + "$"));
      await expect(sections.last()).toBeFocused();
      await expect(sections.last().getByRole("heading")).toBeInViewport();
      if (width === 320)
        await expect(contents.locator("details")).not.toHaveAttribute(
          "open",
          "",
        );
      await main.getByRole("link", { name: "Back to top" }).press("Enter");
      await expect(main.getByRole("heading", { level: 1 })).toBeInViewport();
    }
  });
}

test("enlarged text keeps public navigation and policy actions reachable", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 690 });
    await page.goto("/privacy");
    await page.evaluate(() => {
      const sheet = document.styleSheets[0];
      sheet.insertRule(
        ":root{font-size:32px!important}",
        sheet.cssRules.length,
      );
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width);
    const open = page.getByRole("button", { name: "Open navigation menu" });
    await open.press("Enter");
    const dialog = page.getByRole("dialog");
    const nav = dialog.getByRole("navigation", { name: "Mobile navigation" });
    await expect(nav).toBeVisible();
    await nav.locator("summary").press("Enter");
    const item = nav.getByRole("link", { name: "Our impact" });
    await item.focus();
    await expect(item).toBeInViewport();
    await expect(item).toHaveAttribute("href", "/impact");
    const last = dialog.getByRole("link", {
      name: "Read on Substack — Future Physicians newsletter",
    });
    await last.focus();
    await expect(last).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    const footer = page.getByRole("navigation", { name: "Footer" });
    await expect(
      footer.getByRole("link", { name: "Data requests" }),
    ).toHaveAttribute("href", "/data-deletion");
    expect(
      await footer.evaluate((el) =>
        [...el.querySelectorAll("a")].every(
          (a) => a.getBoundingClientRect().right <= innerWidth + 1,
        ),
      ),
    ).toBe(true);
  }
});

test("unknown public addresses keep a searchable directory path", async ({
  browser,
  baseURL,
}) => {
  // A 404 document is intentional. All subsequent responses should be clean.
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 375, height: 762 },
  });
  try {
    const page = await context.newPage();
    const failures: string[] = [];
    page.on("pageerror", (err) => failures.push(err.message));
    page.on("response", (r) => {
      if (
        r.status() >= 400 &&
        new URL(r.url()).pathname !== "/example-missing-page"
      )
        failures.push(r.url());
    });
    const response = await page.goto("/example-missing-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    const search = page.getByRole("searchbox", {
      name: "Search opportunities",
    });
    await search.fill("community");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/opportunities\?q=community$/);
    await expect(page.getByRole("main")).toBeVisible();
    expect(failures).toEqual([]);
  } finally {
    await context.close();
  }
});
