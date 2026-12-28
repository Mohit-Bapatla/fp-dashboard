import { expect, test } from "./fixtures";

test("compare two listings in place and return to the keyboard trigger", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/opportunities");
  const articles = page.locator("article[id^=listing-]");
  test.skip((await articles.count()) < 2, "Two published listings are needed.");
  const buttons = articles.getByRole("button", { name: /^Compare / });
  await buttons.first().click();
  const dock = page.getByRole("group", { name: "Comparison", exact: true });
  await expect(
    articles.first().getByRole("group", { name: "Comparison" }),
  ).toBeVisible();
  const first = await dock.boundingBox(),
    second = await articles.nth(1).boundingBox();
  expect(first!.y + first!.height).toBeLessThanOrEqual(second!.y + 1);
  const trigger = buttons.nth(1);
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Compare opportunities" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Clear comparison" }).click();
  await expect(dock).toHaveCount(0);
});

test("keep a prior-page selection reachable when comparing across results pages", async ({
  page,
}) => {
  await page.goto("/opportunities");
  const next = page.getByRole("link", { name: "Next", exact: true });
  test.skip(
    !(await next.isVisible()),
    "Two pages of published listings are needed.",
  );
  const buttons = page
    .locator("article[id^=listing-]")
    .getByRole("button", { name: /^Compare / });
  await buttons.first().click();
  await next.click();
  await expect(page).toHaveURL(/page=2/);
  await expect(
    page.getByRole("group", { name: "Comparison", exact: true }),
  ).toBeVisible();
  await buttons.first().click();
  const dialog = page.getByRole("dialog", { name: "Compare opportunities" });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: /^Remove / })
    .first()
    .click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Clear comparison" }),
  ).toBeVisible();
});
