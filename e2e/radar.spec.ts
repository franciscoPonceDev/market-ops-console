import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, expectNothingSpills, openDashboard } from "./helpers";

const legend = (page: Page) => page.getByRole("list", { name: "Compared" });
const figures = (page: Page) =>
  page.getByRole("group", { name: "Show figures for" });

test("a deep link compares what it names", async ({ page }) => {
  await openDashboard(page, "/?compare=de,gb");
  await expect(legend(page).getByRole("link")).toHaveText([
    "Germany",
    "United Kingdom",
  ]);
  await expect(page.getByTestId("radar-caption")).toContainText("Germany");
});

test("keyboard only: add a market, change the figures, and drill from the legend", async ({
  page,
}) => {
  await openDashboard(page, "/?compare=de,gb");
  const france = page.getByRole("checkbox", { name: "France" });
  await france.focus();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/compare=de,gb,fr/);
  await expect(france).toBeFocused();
  await figures(page).getByRole("radio", { name: "Revenue" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("radar-caption")).toHaveText(/^YoY: /);
  await legend(page).getByRole("link", { name: "France" }).focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 2, name: "France, May 2026" }),
  ).toBeFocused();
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 1280]) {
    test(`the comparison with its table open is axe clean and fits, ${scheme} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await openDashboard(page, "/?compare=de,gb,fr,it,es");
      await page
        .getByRole("button", { name: "View comparison as table" })
        .click();
      await expect(
        page.getByRole("table", { name: "Markets compared, May 2026" }),
      ).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
      if (width === 320) await expectNothingSpills(page);
    });
  }
}
