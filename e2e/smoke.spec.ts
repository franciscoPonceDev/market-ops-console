import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

test("home renders and has no axe violations", async ({ page }) => {
  await openDashboard(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Market Operations Console" }),
  ).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
