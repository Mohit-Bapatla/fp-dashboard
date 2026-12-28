import { expect, test } from "./fixtures";

for (const width of [390, 1440]) {
  test(`programs stay expanded in one vertical sequence at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/programs");
    await page.evaluate(() => document.fonts.ready);
    const rows = page.locator("main section[aria-labelledby^='program-']");
    await expect(rows).toHaveCount(4);
    const positions = await rows.evaluateAll((sections) =>
      sections.map((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        const image = row.querySelector("img")!.getBoundingClientRect();
        const title = row.querySelector("h2")!.getBoundingClientRect();
        return { top, bottom, imageFirst: image.x < title.x };
      }),
    );
    for (const [index, position] of positions.entries()) {
      if (index)
        expect(position.top).toBeGreaterThanOrEqual(
          positions[index - 1].bottom - 1,
        );
      if (width === 1440) expect(position.imageFirst).toBe(index % 2 === 0);
      const row = rows.nth(index);
      await expect(row.locator("img")).toBeVisible();
      await expect(row.getByRole("link").first()).toBeVisible();
      await expect(row.locator("p").last()).toBeVisible();
    }
  });

  test(`the four illustrated impact stops stay connected at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/impact");
    await page.evaluate(() => document.fonts.ready);
    const stops = page.locator("#organization-impact li");
    await expect(stops.locator("h2 strong")).toHaveText([
      "3,000+",
      "200",
      "$500K",
      "20K",
    ]);
    await expect(stops.nth(1)).toContainText("November 2026");
    const road = await stops.evaluateAll((items) =>
      items.map((item) => {
        const image = item.querySelector("img")!.getBoundingClientRect();
        const path = item.querySelector("svg")!.getBoundingClientRect();
        return {
          width: image.width,
          startX: path.left,
          endX: path.right,
          startY: path.top,
          endY: path.bottom,
        };
      }),
    );
    for (const [index, segment] of road.entries()) {
      expect(segment.width).toBeGreaterThan(width === 1440 ? 240 : 95);
      if (!index) continue;
      const previous = road[index - 1];
      const gap =
        width === 1440
          ? segment.startX - previous.endX
          : segment.startY - previous.endY;
      expect(Math.abs(gap)).toBeLessThanOrEqual(2);
    }
  });
}

test("each application method shows its own illustration and instructions without moving the guide", async ({
  page,
}) => {
  await page.goto("/students#application-guide");
  await page.evaluate(() => document.fonts.ready);
  const choices = page
    .getByRole("group", { name: "Application method" })
    .getByRole("button");
  const guide = page.locator("#method-note");
  const active = guide.locator('[data-shown="true"]');
  await choices.first().focus();
  const height = (await guide.boundingBox())!.height;
  for (const [index, [heading, scene]] of [
    ["Use your FP profile", "review-table"],
    ["Apply with the host", "notice"],
    ["Request an introduction", "postbox"],
  ].entries()) {
    if (index) await page.keyboard.press("ArrowDown");
    await expect(choices.nth(index)).toBeFocused();
    await expect(choices.nth(index)).toHaveAttribute("aria-pressed", "true");
    await expect(guide.getByRole("heading")).toHaveText(heading);
    await expect(active.locator("img")).toHaveAttribute(
      "src",
      `/model/atelier/${scene}.webp`,
    );
    await expect(guide.locator("[inert]")).toHaveCount(2);
    expect((await guide.boundingBox())!.height).toBeCloseTo(height, 0);
  }
  await choices.nth(1).hover();
  await expect(guide.getByRole("heading")).toHaveText("Apply with the host");
});
