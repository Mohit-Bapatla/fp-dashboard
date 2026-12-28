import { expectContactPage } from "./contact-page";
import { expect, test } from "./fixtures";

test("chapter guide carries keyboard focus into the first meeting planner", async ({
  page,
}) => {
  await page.goto("/chapters#chapter-steps");
  const guide = page.locator("#chapter-steps");
  const steps = guide.getByRole("group", { name: "Choose a chapter stage" });
  const plannerLink = guide.getByRole("link", {
    name: "Choose a meeting idea",
  });

  await expect(
    guide.getByRole("link", { name: "Open chapter application", exact: true }),
  ).toHaveAttribute("href", /^https:\/\/docs\.google\.com\/forms\//);
  await steps.getByRole("button", { name: "Plan" }).focus();
  await page.keyboard.press("Tab");
  for (const stage of ["Apply", "Review", "Launch"]) {
    const next = guide.getByRole("button", {
      name:
        stage === "Apply" ? "See application steps" : "Next step · " + stage,
      exact: true,
    });
    await expect(next).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(steps.getByRole("button", { name: stage })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await expect(plannerLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/chapters#first-meeting$/);
  const planner = page.locator("#first-meeting");
  await planner.getByRole("button", { name: "Compare listings" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(
    planner.getByRole("link", { name: "Watch the seminar" }),
  ).toHaveAttribute("href", "/events/global-healthcare-seminar-2025");
  await page.keyboard.press("End");
  await expect(
    planner.getByRole("link", { name: "Explore service roles" }),
  ).toHaveAttribute("href", "/opportunities?type=VOLUNTEERING");
  await expect(
    planner.getByRole("link", { name: "Chapter and event FAQs" }),
  ).toHaveAttribute("href", "/faq#chapters-events");
});

test("FAQ topic jumps, multi-open answers, and filtered returns work on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/faq");
  const menu = page.locator("main details").first();
  await menu.locator("summary").click();
  await menu.getByRole("link", { name: /Chapters and events/ }).click();
  await expect(page).toHaveURL(/\/faq#chapters-events$/);
  await expect(menu).not.toHaveAttribute("open");
  const group = page.locator("#chapters-events");
  const first = group.getByRole("button", {
    name: "Can my school start a chapter?",
  });
  const second = group.getByRole("button", {
    name: "Does every chapter receive funding?",
  });
  await first.click();
  await second.click();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(second).toHaveAttribute("aria-expanded", "true");

  await group.getByRole("link", { name: "All topics" }).click();
  const input = page.getByRole("searchbox");
  await input.fill("  EVENTS    hospital   ");
  await expect(page.getByRole("status")).toHaveText("1 matching question");
  await expect(second).toBeVisible();
  await group.getByRole("link", { name: "All topics" }).click();
  await expect(input).toHaveValue("");
  await expect(page.locator("#student-accounts")).toBeVisible();
  await input.fill("no-such-question-123");
  await page.getByRole("button", { name: "Show all questions" }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
});

test("contact addresses fit small screens, report copy outcomes, and keep native drafts", async ({
  page,
}) => {
  // Exercise browser refusal and confirmation without modifying the system clipboard.
  await page.addInitScript(() => {
    let refused = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(value: string) {
          if (!refused || value !== "outreach@futurephysicians.org") {
            refused = true;
            throw new DOMException("Permission denied", "NotAllowedError");
          }
        },
      },
    });
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/contact#partnerships");
  await expectContactPage(page);
  await page.evaluate(() => document.fonts.ready);
  const addresses = page.locator('main a[href^="mailto:"]');
  await expect(addresses).toHaveCount(3);
  const measurements = await addresses.evaluateAll((links) =>
    links.map((link) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      const rect = range.getBoundingClientRect();
      return (
        range.getClientRects().length === 1 &&
        rect.x >= 0 &&
        rect.right <= innerWidth
      );
    }),
  );
  expect(measurements).toEqual([true, true, true]);
  const team = page.locator("#partnerships");
  const address = team.getByRole("link", {
    name: "outreach@futurephysicians.org",
    exact: true,
  });
  await expect(address).toBeInViewport();
  await expect(address).toHaveAttribute(
    "href",
    "mailto:outreach@futurephysicians.org?subject=Future%20Physicians%20Partnership%20Inquiry",
  );
  const copy = team.getByRole("button", {
    name: "Copy outreach@futurephysicians.org",
  });
  await copy.focus();
  await page.keyboard.press("Enter");
  await expect(team.getByRole("status")).toContainText("copy it manually");
  await expect(address).toBeVisible();
  await page.keyboard.press("Space");
  await expect(team.getByRole("status")).toHaveText("Email address copied.");
  await expect(copy).toBeFocused();
});

test("moving over a chapter option previews it without waiting for the mouse to stop", async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/chapters");
  const service = page
    .getByRole("group", { name: "Chapter activities" })
    .getByRole("button", { name: "Service" });
  await service.scrollIntoViewIfNeeded();
  // Drive the browser clock so the assertion is independent of runner speed.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(now + 10_000));
  await service.hover();
  await page.clock.runFor(32);
  await expect(service).toHaveAttribute("aria-pressed", "true");
});

test("moving across the chapter key to an action keeps its destination", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/chapters");
  const choices = page.getByRole("group", { name: "Chapter activities" });
  const service = choices.getByRole("button", { name: "Service" });
  await service.hover();
  await expect(service).toHaveAttribute("aria-pressed", "true");
  const action = page.locator("#gd-reader").getByRole("link");
  await expect(action).toHaveAttribute(
    "href",
    "/opportunities?type=VOLUNTEERING",
  );
  const target = await action.boundingBox();
  expect(target).not.toBeNull();
  await page.mouse.move(target!.x + 10, target!.y + 12, { steps: 16 });
  await expect(service).toHaveAttribute("aria-pressed", "true");
  await expect(action).toHaveAttribute(
    "href",
    "/opportunities?type=VOLUNTEERING",
  );
});

test("a click near the edge of a chapter step keeps its action on the way across", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/chapters#chapter-steps");
  const steps = page.getByRole("group", { name: "Choose a chapter stage" });
  await page.evaluate(() => document.fonts.ready);
  await steps.evaluate((group) =>
    group.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const plan = steps.getByRole("button", { name: "Plan" });
  const button = await plan.boundingBox();
  await plan.click({
    position: { x: button!.width - 6, y: button!.height / 2 },
  });
  const action = page.getByRole("button", { name: "See application steps" });
  await expect(action).toBeVisible();
  const target = await action.boundingBox();
  await page.mouse.move(
    target!.x + target!.width / 2,
    target!.y + target!.height / 2,
    { steps: 16 },
  );
  await expect(plan).toHaveAttribute("aria-pressed", "true");
  await expect(action).toBeVisible();
});

test("chapter activities still work when the book image cannot load", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // A successful response with undecodable bytes exercises the rendering
  // fallback without requiring a failed HTTP request.
  await page.route("**/model/*/chapter-book*.*", (route) =>
    route.fulfill({ contentType: "image/webp", body: "incomplete image" }),
  );
  await page.goto("/chapters");
  const book = page.getByRole("group", { name: "Explore the chapter model" });
  const speaker = book.getByRole("button", { name: "Stop 3 · Speakers" });
  await expect
    .poll(() =>
      speaker.evaluate((button) => getComputedStyle(button, "::after").content),
    )
    .toContain("Speakers");
  await speaker.click();
  await expect(page.locator("#gd-reader").getByRole("link")).toHaveAttribute(
    "href",
    "/events/global-healthcare-seminar-2025",
  );
});
