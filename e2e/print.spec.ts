import { expect, test } from "@playwright/test";
import { dashboardHeading } from "./helpers";

// Printing from the menu: no scroll and no key press first, and the print doesn't wait for a download.
test("on a desktop every drawing is there to print without scrolling", async ({
  page,
}) => {
  await page.goto("/");
  await expect(dashboardHeading(page)).toBeVisible();
  await expect(page.locator(".recharts-wrapper")).toHaveCount(2);
  await expect(page.locator("svg[data-panel]")).toHaveCount(2);
  await expect(page.getByText(/^Loading (chart|map)…$/)).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
