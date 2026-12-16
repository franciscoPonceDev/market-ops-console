import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectNothingSpills, openDashboard } from "./helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const VIEWS = [
  "/?market=de&period=2026-05",
  "/?mode=analyst",
  "/?region=eu&product=veltrix&mode=Analyst",
];

const openSparklineTable = (page: Page) =>
  page.getByRole("button", { name: "View as table" }).click();

test("an invalid link shows the portfolio and says what was ignored", async ({
  page,
}) => {
  await openDashboard(page, "/?market=zz&period=2031-01");
  await expect(
    page.getByRole("heading", { level: 2, name: "Portfolio, May 2026" }),
  ).toBeVisible();
  await expect(
    page.getByText("Ignored from this link: market “zz”, period “2031-01”."),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Period" })).toHaveValue(
    "2026-05",
  );
  await expect(page).toHaveURL(/\?market=zz&period=2031-01$/);
});

for (const scheme of ["light", "dark"] as const) {
  for (const [label, viewport] of [
    ["1280px", { width: 1280, height: 800 }],
    ["320px", { width: 320, height: 800 }],
  ] as const) {
    for (const [index, url] of VIEWS.entries()) {
      test(`no WCAG 2.2 AA axe violations: ${url}, ${scheme}, ${label}`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme: scheme });
        await openDashboard(page, url);
        // The table is open on the second view only, so both states are scanned.
        if (index === 1) await openSparklineTable(page);
        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
}

for (const width of [320, 1024]) {
  for (const url of VIEWS) {
    test(`nothing spills out at ${width}px: ${url}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDashboard(page, url);
      await expectNothingSpills(page);
      await openSparklineTable(page);
      await expectNothingSpills(page);
    });
  }
}
