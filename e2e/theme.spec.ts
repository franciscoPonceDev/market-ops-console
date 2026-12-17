import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { AXE_TAGS, openDashboard } from "./helpers";

const toggle = (page: import("@playwright/test").Page) =>
  page.getByRole("banner").getByRole("button", { name: "Dark theme" });

test("the header toggle switches the theme, and a reload keeps it", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openDashboard(page);
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await toggle(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
});

test("a saved theme is applied before the app's code runs, so it doesn't flash", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openDashboard(page);
  await toggle(page).click();

  // Without the app's code, only the small theme script can set the theme.
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const canvas = await page.evaluate(
    () => getComputedStyle(document.body).colorScheme,
  );
  expect(canvas).toBe("dark");
});

test("passes axe with the theme forced to dark on a light system", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openDashboard(page);
  await toggle(page).click();
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
});
