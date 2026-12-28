import { expect, test } from "./fixtures";

const fundraisingMailto =
  "mailto:fundraising@futurephysicians.org?subject=Funding%20Future%20Physicians";
const partnershipMailto =
  "mailto:outreach@futurephysicians.org?subject=Future%20Physicians%20Partnership%20Inquiry";
const fundraisingContact = "/contact#fundraising";
const generalSupportContact = "/contact#general-support";
const partnershipContact = "/contact#partnerships";

// The campus site carries the team's dated report. Live directory totals
// are independent and come from the database on each filtered request.
const organizationMetrics = [
  ["3,000+", "Students served"],
  ["$500K", "Youth-intern wage funding"],
] as const;

const impactMethodologyNote =
  "FP did not raise these funds or pay interns directly.";
const substackAccessibleName =
  "Read on Substack — Future Physicians newsletter";

const publicRoutes = [
  "/programs",
  "/opportunities",
  "/students",
  "/partners",
  "/events",
  "/events/global-healthcare-seminar-2025",
  "/chapters",
  "/about",
  "/impact",
  "/support",
  "/faq",
  "/contact",
  "/accessibility",
  "/data-deletion",
  "/privacy",
  "/terms",
] as const;

const refinementAuditRoutes = [
  "/",
  "/support",
  "/contact",
  "/events/global-healthcare-seminar-2025",
  "/partners",
  "/students",
  "/chapters",
  "/faq",
  "/opportunities",
] as const;

const requiredViewports = [
  { width: 1920, height: 1080 },
  { width: 1280, height: 800 },
  { width: 393, height: 852 },
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 430, height: 932 },
  { width: 390, height: 844 },
  { width: 375, height: 812 },
  { width: 360, height: 800 },
  { width: 320, height: 700 },
] as const;

test("homepage explains the product and exposes the public navigation", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Future Physicians/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "From classroom to clinic.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Primary navigation" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore the campus" }),
  ).toHaveAttribute("href", "#campus");
  await expect(
    page.getByRole("link", { name: "Find opportunities" }).first(),
  ).toHaveAttribute("href", "/opportunities");
  await expect(
    page.getByRole("link", { name: "Sign In", exact: true }).first(),
  ).toHaveAttribute("href", "/sign-in");

  const footer = page.getByRole("contentinfo");
  for (const [name, href] of [
    ["Events", "/events"],
    ["Chapters", "/chapters"],
    ["Support Us", "/support"],
    ["Impact", "/impact"],
  ] as const) {
    await expect(
      footer.getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  }
});

test("homepage keeps the approved metrics and removes unrelated program previews", async ({
  page,
}) => {
  await page.goto("/");

  expect(
    await page.locator("#main-content > section").count(),
  ).toBeLessThanOrEqual(6);

  const report = page.locator("#impact");
  await expect(report).toContainText("FP team report · November 2026");
  await expect(report).not.toContainText("150 verified opportunities");
  await expect(report.locator("dl")).toContainText("3,000+");
  await expect(report.locator("dl")).toContainText("$500K");
  await report.getByRole("button", { name: "All figures" }).click();
  await expect(
    report.getByText(impactMethodologyNote, { exact: false }),
  ).toBeVisible();
  const entrances = page.getByRole("navigation", { name: "Choose your path" });
  for (const href of ["/partners", "/opportunities", "/support"]) {
    await expect(entrances.locator(`a[href="${href}"]`)).toBeVisible();
  }
  await expect(
    page.getByText("Create Partner Workspace", { exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  await expect(page.getByText("Registrations", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Bring Future Physicians to your school.",
    }),
  ).toHaveCount(0);
  for (const grantAmount of ["$15,000", "$1,000", "$720"]) {
    await expect(page.getByText(grantAmount, { exact: true })).toHaveCount(0);
  }

  await expect(page.locator("#homepage-faq a")).toHaveAttribute("href", "/faq");
  await expect(page.locator("#partner-inquiry a")).toHaveAttribute(
    "href",
    "/partners",
  );
});

test("campus map gives the illustration room alongside its accessible description", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const campus = page.locator("#campus");
  const art = campus.locator(".campus-art");
  const copy = campus.locator("#destination");
  await expect(art).toBeVisible();
  await expect(copy).toBeVisible();
  const [model, text] = await Promise.all([
    art.boundingBox(),
    copy.boundingBox(),
  ]);
  expect(model!.width).toBeGreaterThan(600);
  expect(text!.width).toBeGreaterThan(260);
  expect(model!.x + model!.width).toBeLessThanOrEqual(text!.x + 1);
  await expect(
    campus.getByRole("link", { name: /Browse opportunities/ }).first(),
  ).toHaveAttribute("href", "/opportunities");
});

test("mobile navigation is keyboard-accessible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Students", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: substackAccessibleName }),
  ).toHaveAttribute("href", "https://futurephysicians.substack.com/");
  await expect(
    page.getByRole("button", { name: "Close navigation menu" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          document.activeElement?.closest('[role="dialog"]') ??
          document.activeElement?.closest("[data-popup-open]"),
        ),
      ),
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("desktop Explore disclosure exposes state and closes with Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const trigger = page.getByRole("button", { name: "Explore" });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("link", { name: /Opportunities\s+Browse verified/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("key public pages avoid horizontal overflow at required breakpoints", async ({
  page,
}) => {
  test.setTimeout(150_000);

  for (const viewport of requiredViewports) {
    // Resize an empty document so Chromium cannot start a superseded
    // <picture> source download during the next navigation.
    await page.goto("about:blank");
    await page.setViewportSize(viewport);
    for (const url of refinementAuditRoutes) {
      await page.goto(url, { waitUntil: "load" });
      await expect(page.locator("#main-content")).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(url);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.scrollWidth,
        `${url} overflowed at ${viewport.width} x ${viewport.height}`,
      ).toBeLessThanOrEqual(dimensions.clientWidth + 1);
    }
  }

  for (const url of publicRoutes.filter(
    (route) => !(refinementAuditRoutes as readonly string[]).includes(route),
  )) {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(url, { waitUntil: "load" });
    await expect(page.locator("#main-content")).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(url);
    await page.evaluate(() => document.fonts.ready);
    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(
      dimensions.clientWidth + 1,
    );
  }
});

test("support metadata includes canonical social sharing images", async ({
  page,
}) => {
  await page.goto("/support");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.futurephysicians.org/support",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://www.futurephysicians.org/og.png",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://www.futurephysicians.org/og.png",
  );
});

test("support page includes fiscal-sponsor disclosure and exact inquiry destinations", async ({
  page,
}) => {
  await page.goto("/support");

  for (const value of ["$15,000", "$1,000", "$720"]) {
    await expect(page.getByText(value, { exact: true })).toHaveCount(0);
  }
  await expect(
    page.getByText(/fiscally sponsored by The Hack Foundation/i).first(),
  ).toBeVisible();
  await expect(page.getByText(/official receipt from HCB/i)).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Review HCB fiscal-sponsorship information",
    }),
  ).toHaveAttribute("href", "https://hcb.hackclub.com/branding");
  await expect(
    page.getByText(/These are neutral operating categories/i),
  ).toHaveCount(0);
  await expect(page.getByText(/approved public content/i)).toHaveCount(0);
  await expect(page.getByText("Funding transparency")).toHaveCount(0);
  await expect(page.getByText("Financial transparency boundaries")).toHaveCount(
    0,
  );
  await expect(
    page.getByText("outreach@futurephysicians.org", { exact: true }),
  ).toBeVisible();
  const discussFunding = page
    .getByRole("link", { name: /Discuss sponsorship/i })
    .first();
  await expect(discussFunding).toHaveAttribute("href", fundraisingContact);

  const fundraisingLinks = page.getByRole("link", {
    name: "fundraising@futurephysicians.org",
    exact: true,
  });
  expect(await fundraisingLinks.count()).toBeGreaterThan(0);
  for (const link of await fundraisingLinks.all()) {
    await expect(link).toHaveAttribute("href", fundraisingMailto);
  }

  const partnershipLinks = page.getByRole("link", {
    name: "outreach@futurephysicians.org",
    exact: true,
  });
  expect(await partnershipLinks.count()).toBeGreaterThan(0);
  for (const link of await partnershipLinks.all()) {
    await expect(link).toHaveAttribute("href", partnershipMailto);
  }

  await discussFunding.click();
  await expect(page).toHaveURL(/\/contact#fundraising$/);
  const fundraisingSection = page.locator("#fundraising");
  await expect(fundraisingSection).toBeVisible();
  await expect(
    fundraisingSection.getByRole("link", {
      name: "fundraising@futurephysicians.org",
      exact: true,
    }),
  ).toHaveAttribute("href", fundraisingMailto);
  await expect
    .poll(async () => (await fundraisingSection.boundingBox())?.y ?? 0)
    .toBeGreaterThanOrEqual(72);
});

test("support addresses reflow within their column at double text size", async ({
  page,
}) => {
  await page.goto("/support");
  await page.addStyleTag({ content: ":root { font-size: 200% !important }" });
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 390, 900, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const href of [fundraisingMailto, partnershipMailto]) {
      const text = page.locator(`main a[href="${href}"] span`).first();
      await expect(text).toBeVisible();
      const fits = await text.evaluate((node) => {
        const parent = node
          .closest("a")!
          .parentElement!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].every(
          (line) =>
            line.left >= Math.max(-1, parent.left - 1) &&
            line.right <= Math.min(innerWidth + 1, parent.right + 1),
        );
      });
      expect(fits, `Email at ${width}px`).toBeTruthy();
    }
  }
});

test("fundraising email stays atomic and inside the viewport on mobile", async ({
  page,
}) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/support", { waitUntil: "domcontentloaded" });

    const fundraisingLinks = page.getByRole("link", {
      name: "fundraising@futurephysicians.org",
      exact: true,
    });
    expect(await fundraisingLinks.count()).toBeGreaterThan(0);

    const linkLayouts = await fundraisingLinks.evaluateAll((links) =>
      links.map((link) => {
        const nowrapElement = link.querySelector("span") ?? link;
        const range = document.createRange();
        range.selectNodeContents(nowrapElement);
        const lineTops = new Set(
          [...range.getClientRects()]
            .filter((rect) => rect.width > 0 && rect.height > 0)
            .map((rect) => Math.round(rect.top)),
        );
        const rect = nowrapElement.getBoundingClientRect();

        return {
          left: rect.left,
          lineCount: lineTops.size,
          right: rect.right,
          whiteSpace: getComputedStyle(nowrapElement).whiteSpace,
        };
      }),
    );

    for (const layout of linkLayouts) {
      expect(layout.whiteSpace).toBe("nowrap");
      expect(layout.lineCount).toBe(1);
      expect(layout.left).toBeGreaterThanOrEqual(-1);
      expect(layout.right).toBeLessThanOrEqual(width + 1);
    }

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(
      dimensions.clientWidth + 1,
    );
  }
});

test("general support navigation lands on the visible contact section", async ({
  page,
}) => {
  await page.goto("/faq");
  // Jumping to the fragment can place the chapters link under a stationary
  // pointer. That should never start a second route or warm its layout.
  const unrelated: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path === "/chapters") unrelated.push(path);
  });
  const contactSupport = page.getByRole("link", { name: "Contact support" });
  await expect(contactSupport).toHaveAttribute("href", generalSupportContact);
  await contactSupport.click();

  await expect(page).toHaveURL(/\/contact#general-support$/);
  const supportSection = page.locator("#general-support");
  await expect(supportSection).toBeInViewport();
  await expect(
    supportSection.getByRole("link", {
      name: "support@futurephysicians.org",
      exact: true,
    }),
  ).toHaveAttribute("href", "mailto:support@futurephysicians.org");

  await page.goto("/contact");
  await expect(
    page.getByText(
      /Do not email passwords, full identification documents, private student records/i,
    ),
  ).toBeVisible();
  await expect(
    page.getByText("No response time is promised on this page.", {
      exact: true,
    }),
  ).toHaveCount(0);
  const samePageSupport = page.getByRole("link", {
    name: "Find general support",
  });
  await expect(samePageSupport).toHaveAttribute("href", "#general-support");
  await samePageSupport.click();
  await expect(page).toHaveURL(/\/contact#general-support$/);
  await expect(supportSection).toBeInViewport();
  expect(unrelated).toEqual([]);
});

test("partners page uses approval-based outreach and preserves sign-in", async ({
  page,
}) => {
  await page.goto("/partners");

  await expect(
    page.getByText("Create Partner Workspace", { exact: true }),
  ).toHaveCount(0);

  const outreachLinks = page.getByRole("link", {
    name: /Contact Our Outreach Team/i,
  });
  expect(await outreachLinks.count()).toBeGreaterThan(0);
  for (const link of await outreachLinks.all()) {
    await expect(link).toHaveAttribute("href", partnershipContact);
  }

  await expect(
    page.getByRole("link", {
      name: /Partner sign in/i,
    }),
  ).toHaveAttribute("href", /\/sign-in(?:\?|$)/);

  await outreachLinks.first().click();
  await expect(page).toHaveURL(/\/contact#partnerships$/);
  const partnershipSection = page.locator("#partnerships");
  await expect(partnershipSection).toBeVisible();
  await expect(
    partnershipSection.getByRole("link", {
      name: "outreach@futurephysicians.org",
      exact: true,
    }),
  ).toHaveAttribute("href", partnershipMailto);
});

test("impact page keeps exact metrics and removes the metric glossary", async ({
  page,
}) => {
  await page.goto("/impact");

  for (const [value, label] of organizationMetrics) {
    const metricLabel = page.getByText(label, { exact: true }).first();
    await expect(metricLabel).toBeVisible();
    await expect(metricLabel.locator("..")).toContainText(value);
  }
  await expect(
    page.getByText(impactMethodologyNote, { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Metric glossary", { exact: false })).toHaveCount(
    0,
  );
  await expect(page.locator("#definitions")).toHaveCount(0);
  await expect(page.locator('a[href="#definitions"]')).toHaveCount(0);
});

test("newsletter destinations use the official accessible Substack mark", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/contact",
    "/events",
    "/events/global-healthcare-seminar-2025",
  ]) {
    await page.goto(route);
    const links = page.getByRole("link", { name: substackAccessibleName });
    expect(
      await links.count(),
      `${route} should expose Substack`,
    ).toBeGreaterThan(0);

    for (const link of await links.all()) {
      await expect(link).toHaveAttribute(
        "href",
        "https://futurephysicians.substack.com/",
      );
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link.locator("svg[data-substack-mark]")).toHaveCount(1);
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("FAQ answers and structured data use the same approved wording", async ({
  page,
}) => {
  await page.goto("/faq");

  const expectedAnswers = {
    "Is Future Physicians free for students?":
      "Yes. Creating a student profile and using the FP Dashboard is free.",
    "Who can create a student profile?":
      "People age 13 or older who are interested in exploring a healthcare career or gaining healthcare experience can create a student profile.",
    "Does Future Physicians guarantee a placement?":
      "No. Future Physicians helps students find relevant opportunities and stay organized throughout the application process, but each host organization makes its own acceptance and placement decisions.",
  } as const;

  for (const [question, answer] of Object.entries(expectedAnswers)) {
    await page.getByRole("button", { name: question }).click();
    await expect(page.getByText(answer, { exact: true })).toBeVisible();
  }

  const structuredAnswers = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => {
      for (const script of scripts) {
        try {
          const value = JSON.parse(script.textContent ?? "{}");
          if (value["@type"] === "FAQPage") {
            return Object.fromEntries(
              value.mainEntity.map(
                (entry: { acceptedAnswer: { text: string }; name: string }) => [
                  entry.name,
                  entry.acceptedAnswer.text,
                ],
              ),
            );
          }
        } catch {
          // Ignore unrelated structured-data blocks.
        }
      }
      return {};
    });

  for (const [question, answer] of Object.entries(expectedAnswers)) {
    expect(structuredAnswers[question]).toBe(answer);
  }
  expect(Object.values(structuredAnswers).join(" ")).not.toMatch(
    /way more likely|guaranteed acceptance|guaranteed interviews|guaranteed responses/i,
  );
});

test("events and chapters describe their next steps on the canonical site", async ({
  page,
}) => {
  const origin = "https://www.futurephysicians.org";
  const routes = [
    {
      path: "/events",
      title: "Events and Seminar Recordings | Future Physicians",
      description:
        "Watch the recorded Global Healthcare Seminar from September 27, 2025. New event dates are announced here and in our newsletter.",
    },
    {
      path: "/chapters",
      title: "Join or Start a Student Chapter | Future Physicians",
      description:
        "Join a Future Physicians chapter or bring one to your school. Explore meeting ideas and learn how to register a group.",
    },
  ];
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const index = await sitemap.text();
  expect(index).not.toContain("<loc>https://futurephysicians.org");
  let xml = index;
  if (index.includes("<sitemapindex")) {
    expect(index).toContain(`<loc>${origin}/sitemaps/pages.xml</loc>`);
    expect(index).toContain(
      `<loc>${origin}/sitemaps/opportunities-1.xml</loc>`,
    );
    const pages = await page.request.get("/sitemaps/pages.xml");
    expect(pages.ok()).toBe(true);
    xml = await pages.text();
  }
  expect(xml).toContain("<urlset");
  expect(xml).not.toContain("<loc>https://futurephysicians.org");
  const robots = await page.request.get("/robots.txt");
  expect(await robots.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
  for (const { path, title, description } of routes) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      description,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      origin + path,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      origin + path,
    );
    expect(xml).toContain(`<loc>${origin}${path}</loc>`);
  }
});

test("seminar and chapter pages keep their approved destinations", async ({
  page,
}) => {
  await page.goto("/events");
  const recording = page.getByRole("region", { name: "Recordings" });
  await expect(recording).toContainText("Event completed");
  await expect(recording.locator("time")).toHaveAttribute(
    "datetime",
    "2025-09-27",
  );
  await page.goto("/events/global-healthcare-seminar-2025");
  await expect(
    page.getByText("September 27, 2025", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Watch/ }).first(),
  ).toHaveAttribute("href", "https://www.youtube.com/watch?v=6U2EA3O12YY");
  await expect(
    page.getByRole("heading", { name: "Institutional recognition" }),
  ).toBeVisible();
  await expect(page.getByText("UC Riverside", { exact: true })).toBeVisible();
  await expect(
    page.getByText("The George Washington University", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Recognition is not the same as partnership"),
  ).toHaveCount(0);
  await expect(
    page.getByText(/These names are not presented as sponsors/i),
  ).toHaveCount(0);

  await page.goto("/chapters");
  await expect(
    page.getByRole("link", { name: "Find out if my school has a chapter" }),
  ).toHaveAttribute("href", generalSupportContact);
  await expect(
    page
      .getByRole("region", { name: "Join an existing chapter" })
      .getByRole("link", { name: "Contact student support" }),
  ).toHaveAttribute("href", generalSupportContact);
  await expect(
    page.getByRole("link", { name: /Start.*chapter/i }).first(),
  ).toHaveAttribute(
    "href",
    "https://docs.google.com/forms/d/e/1FAIpQLSeT-FOoYXGwLMgDIqr-kTCPGceFSnkgn_FAyp3C_9M9eo6y3g/viewform",
  );
  await expect(
    page.getByRole("heading", { name: "What a chapter is not" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "How to start a chapter.", exact: true }),
  ).toBeVisible();
});

test("legacy support route redirects permanently", async ({ page }) => {
  const response = await page.request.get("/grants-sponsors", {
    maxRedirects: 0,
  });

  expect([307, 308]).toContain(response.status());
  expect(response.headers().location).toBe("/support#grants");

  const donateResponse = await page.request.get("/donate", {
    maxRedirects: 0,
  });
  expect([307, 308]).toContain(donateResponse.status());
  expect(donateResponse.headers().location).toBe("/support#donate");

  await page.goto("/support#donate");
  await expect(page.locator("#donate")).toBeVisible();
});

test("sign-in page loads", async ({ page }) => {
  test.skip(
    process.env.E2E_CLERK_AVAILABLE !== "true",
    "A real Clerk browser-test environment is required.",
  );
  await page.goto("/");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Sign In", exact: true })
    .click();

  await expect(page).toHaveURL(/sign-in/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome back" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByRole("link", { name: /Sign up/i })).toBeVisible();
});

test("sign-up page renders Clerk account creation", async ({ page }) => {
  test.skip(
    process.env.E2E_CLERK_AVAILABLE !== "true",
    "A real Clerk browser-test environment is required.",
  );
  await page.goto("/sign-up");

  await expect(page).toHaveURL(/sign-up/);
  await expect(
    page.getByRole("heading", {
      name: /Create your (?:Future Physicians )?account/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
});

test("signed-out dashboard redirects to sign-in", async ({ page }) => {
  test.skip(
    process.env.E2E_CLERK_AVAILABLE !== "true",
    "Signed-out Clerk routing requires configured development credentials.",
  );

  await page.goto("/dashboard");

  await expect(page).toHaveURL(/sign-in/);
});

test("unknown public opportunity returns not found", async ({ page }) => {
  const response = await page.request.get(
    "/opportunities/not-a-real-opportunity",
    { maxRedirects: 0 },
  );

  expect(response.status()).toBe(404);
});

test("opportunity directory renders real results or its safe failure state", async ({
  page,
}) => {
  const response = await page.goto("/opportunities");

  expect(
    response,
    "The opportunity directory must return a document",
  ).not.toBeNull();
  expect(response?.status()).toBeLessThan(500);
  const resultHeading = page.getByRole("heading", {
    level: 2,
    name: /\d+ verified opportunit(?:y|ies)/,
  });
  const unavailableHeading = page.getByRole("heading", {
    level: 1,
    name: "Opportunities are temporarily unavailable.",
  });
  await expect
    .poll(
      async () =>
        (await resultHeading.count()) + (await unavailableHeading.count()),
      {
        message:
          "The directory must render real query results or the explicit safe failure state",
      },
    )
    .toBeGreaterThan(0);

  if ((await unavailableHeading.count()) > 0) {
    await expect(unavailableHeading).toBeVisible();
    await expect(page.getByText(/Please check back shortly/i)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Contact support" }),
    ).toHaveAttribute("href", generalSupportContact);
    await expect(page.locator("body")).not.toContainText(
      /Prisma|P2021|P2022|public\.Opportunity/,
    );
  } else {
    await expect(resultHeading).toBeVisible();
    if ((await resultHeading.textContent())?.trim().startsWith("0 ")) {
      await expect(
        page.getByRole("heading", {
          name: "No public listings are open right now",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Reset filters" }),
      ).toHaveCount(0);
    }
  }
});
