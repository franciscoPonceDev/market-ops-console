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

for (const scheme of ["light", "dark"] as const) {
  test(`lines match their legend swatches and axis labels use the muted text colour, ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openDashboard(page, "/?market=de");
    const stroke = (el: Element) => getComputedStyle(el).stroke;
    const curves = page.locator(".recharts-line-curve");
    await expect(curves).toHaveCount(3);
    const swatches = page
      .getByRole("list", { name: "Legend" })
      .locator("svg line");
    const lineColours = await curves.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).stroke),
    );
    expect(new Set(lineColours).size).toBe(3);
    for (const [i, colour] of lineColours.entries())
      expect(await swatches.nth(i).evaluate(stroke)).toBe(colour);

    const muted = await page
      .getByText("Revenue, Germany", { exact: true })
      .evaluate((el) => getComputedStyle(el).color);
    const labels = await page
      .locator(".recharts-cartesian-axis-tick-value")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).fill));
    expect(new Set(labels)).toEqual(new Set([muted]));
  });
}

for (const width of [320, 1280]) {
  test(`exact dollars on a small product's axis and table fit at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDashboard(page, "/?market=it&product=zephyra&period=2025-01");
    await page.getByRole("button", { name: "View as table" }).click();
    const table = page.getByRole("table", { name: /^Revenue, / });
    await expect(table).toContainText("$85,627");
    // Compared as fractions: scrollWidth and clientWidth round differently here.
    expect(
      await table.evaluate((el) => {
        if (!el.parentElement) throw new Error("table has no container");
        return (
          el.getBoundingClientRect().right -
          el.parentElement.getBoundingClientRect().right
        );
      }),
    ).toBeLessThanOrEqual(0);
    // A label past the svg's edge would be cut off. Under a pixel is only the glyphs' side spacing.
    const cut = await page
      .locator(".recharts-cartesian-axis-tick-value")
      .evaluateAll((els) =>
        els
          .filter((el) => {
            const svg = el.closest("svg.recharts-surface");
            if (!svg) throw new Error("label outside the chart");
            const label = el.getBoundingClientRect();
            const box = svg.getBoundingClientRect();
            return label.left < box.left - 1 || label.right > box.right + 1;
          })
          .map((el) => el.textContent),
      );
    expect(cut).toEqual([]);
  });
}
