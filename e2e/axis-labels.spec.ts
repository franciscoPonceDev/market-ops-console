import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

const SMALL_PRODUCTS = [
  "/?market=de&product=veltrix&period=2026-03",
  "/?market=it&product=zephyra&period=2025-01",
];

for (const width of [320, 390]) {
  for (const url of SMALL_PRODUCTS) {
    test(`no axis label is cut off at ${width}px: ${url}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDashboard(page, url);
      const cut = await page
        .locator(".recharts-cartesian-axis-tick-value")
        .evaluateAll((els) =>
          els
            .filter((el) => {
              const svg = el.closest("svg.recharts-surface");
              if (!svg) throw new Error("label outside the chart");
              const label = el.getBoundingClientRect();
              const box = svg.getBoundingClientRect();
              // Under a pixel is only the glyphs' side spacing.
              return label.left < box.left - 1 || label.right > box.right + 1;
            })
            .map((el) => el.textContent),
        );
      expect(cut).toEqual([]);
    });
  }
}
