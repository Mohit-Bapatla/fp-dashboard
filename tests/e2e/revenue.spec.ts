import { test, expect } from "./fixtures";

test("greenhouse milestones reveal exact amounts and retain stable accessible progress", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/support");
  const panel = page.getByRole("article", { name: "Total revenue" });
  const rail = panel.getByRole("progressbar");
  const value = await rail.getAttribute("aria-valuetext");
  expect(value).toContain("$50,000");
  await expect(panel).toContainText("$50,000 goal by August 2027");
  await expect(panel).not.toContainText("HCB");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const marks = panel.getByRole("button");
    await expect(marks).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      const mark = marks.nth(i);
      await expect(mark).toHaveAccessibleName(`$${(i + 1) * 10}k`);
      await mark.focus();
      const hint = mark.locator(".gd-bubble");
      await expect(hint).toContainText("$" + (i + 1) * 10 + ",000");
      await expect(mark).toHaveAccessibleDescription(await hint.innerText());
      const bounds = await hint.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      await page.keyboard.press("Escape");
      await expect(hint).toHaveCount(0);
    }
  }
  await expect(rail).toHaveAttribute("aria-valuetext", value!);
});

test("support total works with scripts disabled", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    await page.goto("/support");
    const rail = page.getByRole("progressbar", { name: "Total revenue" });
    await expect(rail).toHaveAttribute("aria-valuemin", "0");
    await expect(rail).toHaveAttribute("aria-valuemax", "50000");
    await expect(rail).toHaveAttribute(
      "aria-valuetext",
      /\$[\d,]+\.\d\d of \$50,000/,
    );
  } finally {
    await context.close();
  }
});
