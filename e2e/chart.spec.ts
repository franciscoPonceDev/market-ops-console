import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("keyboard only: choose March on the chart, then Back returns", async ({
  page,
}) => {
  await openDashboard(page, "/?market=de");
  const latest = page.getByRole("button", { name: /^May 2026:/ });
  for (let presses = 0; presses < 40; presses++) {
    if (await latest.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(latest).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  const march = page.getByRole("button", { name: /^Mar 2026:/ });
  await expect(march).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(
    page.getByRole("heading", { level: 2, name: "Germany, Mar 2026" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\?market=de&period=2026-03$/);
  await expect(march).toBeFocused();

  await page.goBack();
  await expect(
    page.getByRole("heading", { level: 2, name: "Germany, May 2026" }),
  ).toBeVisible();
  await expect(latest).toHaveAttribute("aria-current", "true");
});

for (const scheme of ["light", "dark"] as const) {
  test(`Germany's dip with the table open is axe clean and fits at 320px, ${scheme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ colorScheme: scheme });
    await openDashboard(page, "/?market=de&period=2026-03");
    await expect(
      page.getByRole("button", { name: /^Mar 2026:/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: "View as table" }).click();
    // Germany's products table scrolls in its own card at this width, so only the page and the chart's table are checked.
    const spill = await page
      .getByRole("table", { name: "Revenue, Germany" })
      .evaluate((table) => ({
        page:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        table: table.scrollWidth - (table.parentElement?.clientWidth ?? 0),
      }));
    expect(spill.page).toBeLessThanOrEqual(0);
    expect(spill.table).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
}
