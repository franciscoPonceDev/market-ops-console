import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  AXE_TAGS,
  expectNothingSpills,
  openChartTable,
  openDashboard,
} from "./helpers";

const VIEWS = [
  "/?market=de&period=2026-05",
  "/?mode=analyst",
  "/?region=eu&product=veltrix&mode=Analyst",
];

// The largest product revenue in the dataset, on the selected row: the widest the products table gets.
const WIDEST_PRODUCTS = "/?market=cn&product=veltrix&period=2025-10";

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
        if (index === 1) await openChartTable(page);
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
      await openChartTable(page);
      await expectNothingSpills(page);
    });
  }
}

test("the widest products table fits its card at 1024px", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await openDashboard(page, WIDEST_PRODUCTS);
  await expectNothingSpills(page);
});

test("at 320px the widest products table scrolls inside its card, by keyboard too", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openDashboard(page, WIDEST_PRODUCTS);
  const table = page.getByRole("table", { name: "Products in China" });
  const lastCell = table.getByRole("cell", { name: "104.1%" });
  const rightEdges = () =>
    lastCell.evaluate((cell) => {
      const box = cell.closest("table")?.parentElement;
      if (!box) throw new Error("table has no container");
      return {
        cell: cell.getBoundingClientRect().right,
        box: box.getBoundingClientRect().right,
      };
    });
  const before = await rightEdges();
  expect(before.cell).toBeGreaterThan(before.box);
  expect(before.box).toBeLessThanOrEqual(320);

  await table.getByRole("link", { name: "Nuvora" }).focus();
  for (let presses = 0; presses < 5; presses++)
    await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => {
      const { cell, box } = await rightEdges();
      return cell - box;
    })
    .toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
});

test("the 404 page has its own title", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page).toHaveTitle("Page not found · Market Operations Console");
});
