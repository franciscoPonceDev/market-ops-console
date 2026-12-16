import { expect, type Page } from "@playwright/test";

/** The dashboard renders after hydration, so wait for its heading before checking the page. */
export const dashboardHeading = (page: Page) =>
  page.getByRole("heading", { level: 2, name: /, [A-Z][a-z]{2} \d{4}$/ });

export async function openDashboard(page: Page, url = "/") {
  await page.goto(url);
  await expect(dashboardHeading(page)).toBeVisible();
}
