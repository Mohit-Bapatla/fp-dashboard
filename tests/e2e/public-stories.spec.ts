import { expect, test } from "./fixtures";

test.describe("public stories", () => {
  test("sponsor keyboard choices change the inquiry without leaving the report", async ({
    page,
  }) => {
    await page.goto("/sponsors");
    await page.evaluate(() => document.fonts.ready);
    const rooms = page.getByRole("group", {
      name: "Choose a program to sponsor",
    });
    const panel = page.locator("#sponsor-brief");
    const height = (await panel.boundingBox())!.height;
    const choices = [
      ["Research", "Research opportunities", "Which research listings"],
      ["Chapters", "School chapters", "What materials"],
      ["Events", "Healthcare events", "What would it take"],
    ];
    await rooms.getByRole("button", { name: "Research" }).focus();
    for (const [i, [room, subject, question]] of choices.entries()) {
      if (i) await page.keyboard.press("ArrowRight");
      const active = rooms.getByRole("button", { name: room });
      await expect(active).toBeFocused();
      await expect(active).toHaveAttribute("aria-pressed", "true");
      await expect(panel.locator("[inert]")).toHaveCount(2);
      await expect(panel.getByRole("heading", { level: 3 })).toContainText(
        question,
      );
      const draft = panel.getByRole("link", { name: "Draft an inquiry" });
      const mail = new URL((await draft.getAttribute("href"))!);
      expect(mail.protocol).toBe("mailto:");
      expect(mail.pathname).toBe("fundraising@futurephysicians.org");
      expect(mail.searchParams.get("subject")).toContain(subject);
      expect(mail.searchParams.get("body")).toContain(question);
      expect((await panel.boundingBox())!.height).toBeCloseTo(height, 0);
    }
    await expect(page).toHaveURL(/\/sponsors$/);
  });

  test("moving past adjacent stamps preserves the chosen email", async ({
    page,
  }) => {
    await page.goto("/support#ways-to-help");
    const stamps = page.getByRole("group", { name: "Type of support" });
    const grant = stamps.getByRole("button", { name: "Grant" });
    const email = page.locator('#exp-address a[href^="mailto:fundraising"]');
    await grant.click();
    const before = await email.getAttribute("href");
    await stamps.getByRole("button", { name: "Sponsorship" }).hover();
    await stamps.getByRole("button", { name: "In-kind gift" }).hover();
    await email.hover();
    await expect(grant).toHaveAttribute("aria-pressed", "true");
    await expect(email).toHaveAttribute("href", before!);
    expect(new URL(before!).searchParams.get("subject")).toMatch(
      /Grant opportunity/,
    );
  });

  test("hover changes paths and commitments without a click or a moving target", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about#pathways");
    const paths = page.getByRole("group", { name: "Preview a path" });
    const link = page.locator("#path-story").getByRole("link");
    for (const path of ["Chapters", "Opportunities", "Partners"]) {
      const pin = paths.getByRole("button", { name: "Preview " + path });
      await pin.hover();
      await expect(pin).toHaveAttribute("aria-pressed", "true");
      await expect(link).toHaveAttribute("href", "/" + path.toLowerCase());
    }
    const action = await link.boundingBox();
    await page.mouse.move(action!.x + 12, action!.y + 12, { steps: 32 });
    await expect(link).toHaveAttribute("href", "/partners");
    const values = page.getByRole("group", {
      name: "Read our seven commitments",
    });
    const heading = page.locator("#values-pages").getByRole("heading");
    for (const name of ["Trust", "Service", "Accuracy"]) {
      await values.getByRole("button", { name }).hover();
      await expect(heading).toHaveText(name);
    }
    await expect(page).toHaveURL(/\/about#pathways$/);
  });

  test("about map and commitments share one explanation per choice", async ({
    page,
  }) => {
    await page.goto("/about");
    const paths = page.getByRole("group", { name: "Preview a path" });
    await paths.getByRole("button", { name: "Preview Opportunities" }).focus();
    await page.keyboard.press("End");
    await expect(page.locator("#path-story").getByRole("link")).toHaveAttribute(
      "href",
      "/partners",
    );
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#path-story").getByRole("link")).toHaveAttribute(
      "href",
      "/chapters",
    );
    const commitments = page
      .getByRole("group", { name: "Read our seven commitments" })
      .getByRole("button");
    await expect(commitments).toHaveCount(7);
    await commitments.first().focus();
    for (let position = 0; position < 7; position++) {
      if (position) await page.keyboard.press("ArrowDown");
      const selected = commitments.nth(position);
      await expect(selected).toBeFocused();
      await expect(selected).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.locator("#values-pages").getByRole("heading"),
      ).toHaveCount(1);
      await expect(page.locator("#values-pages [inert]")).toHaveCount(6);
    }
  });

  test("program examples and all three sponsorship inquiries remain available without scripts", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 320, height: 690 },
    });
    try {
      const page = await context.newPage();
      await page.goto("/sponsors");
      await expect(
        page.getByRole("link", { name: "Draft an inquiry" }),
      ).toHaveCount(3);
      await page.goto("/support");
      await expect(
        page.locator('#ways-to-help a[href^="mailto:fundraising"]:visible'),
      ).toHaveCount(3);
      await page.goto("/partners");
      await expect(page.getByText(/literature review/).last()).toBeVisible();
      await expect(
        page.locator('#claim a[href="/partner-onboarding"]'),
      ).toBeVisible();
      await page.goto("/students");
      await expect(
        page.getByText("FP introduction", { exact: true }).last(),
      ).toBeVisible();
      await page.goto("/about");
      await expect(
        page.getByText("Opportunity transparency", { exact: true }).last(),
      ).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
