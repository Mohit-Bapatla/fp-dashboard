import type { Page } from "@playwright/test";

import { expect } from "./fixtures";

// Exercise the destination even in public-only runs. The role tests also
// verify that the dashboard link itself leads here.
export async function expectContactPage(page: Page) {
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Contact Future Physicians",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Find general support", exact: true }),
  ).toHaveAttribute("href", "#general-support");
  await expect(
    page.locator("#general-support").getByRole("heading", {
      level: 2,
      name: "Student & general help",
      exact: true,
    }),
  ).toBeVisible();
}
