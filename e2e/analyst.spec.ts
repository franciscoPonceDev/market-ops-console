import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  AXE_TAGS,
  dashboardHeading,
  expectNothingSpills,
  openDashboard,
} from "./helpers";

const figures = (page: Page) =>
  page.getByRole("table", { name: "Figures by month" });
const scrollBox = (page: Page) =>
  page.getByRole("region", { name: "Figures by month, scrollable" });
const picker = (page: Page) => page.getByRole("combobox", { name: "Period" });

/** The first row below the sticky header, and where the header and box are. */
function view(page: Page) {
  return scrollBox(page).evaluate((box) => {
    const head = box.querySelector("thead th")!.getBoundingClientRect();
    const rows = [...box.querySelectorAll("tbody tr[data-index]")];
    const first = rows.find(
      (row) => row.getBoundingClientRect().bottom > head.bottom + 1,
    );
    return {
      scrollTop: box.scrollTop,
      headOffset: head.top - box.getBoundingClientRect().top,
      first: first?.textContent ?? "",
      gap: (first?.getBoundingClientRect().top ?? 0) - head.bottom,
      rows: rows.length,
    };
  });
}

const firstRow = (page: Page) =>
  expect.poll(async () => (await view(page)).first);

test("opens at the selected month, and follows the month and the view", async ({
  page,
}) => {
  await openDashboard(page, "/?mode=analyst&period=2025-03");
  await expect(figures(page)).toHaveAttribute("aria-rowcount", "1561");
  await firstRow(page).toContain("Mar 2025 (Selected)");
  expect(Math.abs((await view(page)).gap)).toBeLessThanOrEqual(2);

  await picker(page).selectOption("2025-01");
  await firstRow(page).toContain("Jan 2025 (Selected)");

  // A view change repositions even though the month is the same.
  await scrollBox(page).evaluate((box) => (box.scrollTop = 0));
  await page.getByRole("navigation", { name: "Breadcrumb" }).waitFor();
  await page
    .getByRole("link", { name: "Germany", exact: true })
    .first()
    .click();
  await expect(figures(page)).toHaveAttribute("aria-rowcount", "121");
  await firstRow(page).toContain("Jan 2025 (Selected)");

  await figures(page)
    .getByRole("button", { name: "Revenue", exact: true })
    .click();
  await expect.poll(async () => (await view(page)).scrollTop).toBe(0);
});

test("1,560 rows scroll under a fixed header, drawing only a window", async ({
  page,
}) => {
  await openDashboard(page, "/?mode=analyst");
  await firstRow(page).toContain("May 2026");
  await page.evaluate(() => {
    const w = window as unknown as { longTasks: number };
    w.longTasks = 0;
    new PerformanceObserver((list) => {
      w.longTasks += list.getEntries().length;
    }).observe({ type: "longtask" });
  });
  for (let step = 1; step <= 20; step++) {
    await scrollBox(page).evaluate(
      (box, ratio) => (box.scrollTop = box.scrollHeight * ratio),
      step / 20,
    );
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(done)),
    );
  }
  await firstRow(page).toContain("Jun 2024");
  const after = await view(page);
  expect(Math.abs(after.headOffset)).toBeLessThanOrEqual(2);
  expect(after.rows).toBeLessThan(60);
  expect(
    await page.evaluate(
      () => (window as unknown as { longTasks: number }).longTasks,
    ),
  ).toBe(0);
});

test("views stay coordinated through clicks, the picker, Back and reload", async ({
  page,
}) => {
  const heading = dashboardHeading(page);
  await openDashboard(page, "/?mode=analyst");

  // Map marker to a market.
  await page
    .locator("section, div")
    .filter({ has: page.getByRole("heading", { name: "Markets map" }) })
    .last()
    .getByRole("link", { name: /^Germany/ })
    .click();
  await expect(heading).toHaveText("Germany, May 2026");
  await page.goBack();
  await expect(heading).toHaveText("Portfolio, May 2026");

  // Heat map cell to a market and month.
  await page.locator("[data-cell='fr 2026-03']").click();
  await expect(heading).toHaveText("France, Mar 2026");
  await expect(picker(page)).toHaveValue("2026-03");

  // Period picker moves the chart and radar.
  await picker(page).selectOption("2026-01");
  await expect(heading).toHaveText("France, Jan 2026");
  await expect(
    page.getByRole("button", { name: /^Jan 2026: actual/ }),
  ).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "View comparison as table" }).click();
  await expect(
    page.getByRole("table", { name: /compared, Jan 2026$/ }),
  ).toBeVisible();

  // Table row to a product.
  await figures(page)
    .getByRole("link", { name: "France, Veltrix, Jan 2026" })
    .click();
  await expect(heading).toHaveText("Veltrix in France, Jan 2026");
  await expect(heading).toBeFocused();
  await expect(figures(page)).toHaveAttribute("aria-rowcount", "25");
  await page.goBack();
  await expect(heading).toHaveText("France, Jan 2026");
  await page.reload();
  await expect(heading).toHaveText("France, Jan 2026");
  await expect(figures(page)).toHaveAttribute("aria-rowcount", "121");
});

for (const mode of ["executive", "analyst"]) {
  for (const scheme of ["light", "dark"] as const) {
    for (const width of [320, 1280]) {
      test(`${mode} is axe clean and fits, ${scheme} at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await openDashboard(page, `/?mode=${mode}`);
        if (mode === "analyst") {
          await expect(figures(page)).toBeVisible();
          await page.getByRole("button", { name: "Columns" }).click();
        } else {
          await expect(
            page.getByRole("list", { name: "Top risks" }).getByRole("listitem"),
          ).toHaveCount(6);
        }
        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .analyze();
        expect(results.violations).toEqual([]);
        await expectNothingSpills(page);
      });
    }
  }
}
