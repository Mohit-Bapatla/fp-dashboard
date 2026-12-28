import { test, expect } from "./fixtures";

test("readers can filter, clear, and open the guide to a research email", async ({
  page,
}) => {
  await page.goto("/resources");
  const search = page.getByRole("searchbox", { name: "Search field guides" });
  const guides = page.locator('main section li a[href^="/resources/"]');
  const total = await guides.count();
  expect(total).toBeGreaterThan(0);
  await search.fill("zzzzzzzzzz");
  await expect(guides).toHaveCount(0);
  await page.getByRole("button", { name: "Show all guides" }).click();
  await expect(search).toBeFocused();
  await expect(guides).toHaveCount(total);
  await search.fill("research email");
  const letter = guides.filter({ hasText: "How to email a professor" });
  await expect(letter).toHaveCount(1);
  await search.press("Escape");
  await expect(guides).toHaveCount(total);
  await letter.click();
  await expect(page).toHaveURL(/\/resources\/email-a-professor$/);
  await page.getByRole("link", { name: "Sample email", exact: true }).click();
  await expect(page).toHaveURL(/#part-3$/);
  await expect(page.getByRole("blockquote")).toBeInViewport();
  await expect(page.getByRole("blockquote").locator("p")).toHaveCount(3);
  await expect(page.locator("#sources a")).toHaveCount(2);
});

test("readers can compare a skill label to a worked résumé line", async ({
  page,
}) => {
  await page.goto("/resources/research-resume");
  const example = page
    .locator("article dl")
    .filter({ hasText: "Good at data" });
  await expect(example.locator("dt")).toHaveText(["Original", "Revised"]);
  await expect(example.locator("dd").last()).toContainText(
    "Compared three bus routes",
  );
});

test("on a phone a section jump closes the outline and lands below the masthead", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/resources/high-school");
  const navigation = page.getByRole("navigation", { name: "In this guide" });
  await navigation.locator("summary").click();
  await navigation.getByRole("link", { name: "Make a two-week plan" }).click();
  await expect(page).toHaveURL(/#part-3$/);
  await expect(navigation.locator("details")).not.toHaveAttribute("open", "");
  const heading = page.getByRole("heading", { name: "Make a two-week plan" });
  await expect(heading).toBeInViewport();
  await expect
    .poll(async () =>
      heading.evaluate(
        (el) =>
          el.getBoundingClientRect().top >=
          (document.querySelector(".fp-mast")?.getBoundingClientRect().bottom ??
            0),
      ),
    )
    .toBe(true);
});
