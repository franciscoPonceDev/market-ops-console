import { expect, type Page } from "@playwright/test";

/** The dashboard renders after hydration, so wait for its heading before checking the page. */
export const dashboardHeading = (page: Page) =>
  page.getByRole("heading", { level: 2, name: /, [A-Z][a-z]{2} \d{4}$/ });

export async function openDashboard(page: Page, url = "/") {
  await page.goto(url);
  await expect(dashboardHeading(page)).toBeVisible();
  await drawEverything(page);
}

/** The sections further down arrive a moment after the heading, and the charts only near the screen. Printing needs them all, so this asks for the same. */
export async function drawEverything(page: Page) {
  await expect(
    page.getByRole("heading", { level: 3, name: "Compare" }),
  ).toBeVisible();
  // Again if the page wasn't listening yet.
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await expect(page.getByText(/^Loading (chart|map)…$/)).toHaveCount(0, {
      timeout: 500,
    });
  }).toPass();
}

/**
 * Lets a test hold back, fail or count the code that contains `marker`. Chunk names are hashed, so it is found by what it holds.
 * Everything else is served as usual.
 */
export async function interceptChunk(
  page: Page,
  marker: string,
  onChunk: () => Promise<"fail" | "load">,
) {
  await page.route("**/_next/static/**/*.js", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes(marker) && (await onChunk()) === "fail")
      return route.abort();
    return route.fulfill({ response, body });
  });
}

export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

export const openChartTable = (page: Page) =>
  page.getByRole("button", { name: "View as table" }).click();

/** No sideways page scroll, no table wider than its container, and no text spilling out of a cell or box. */
export async function expectNothingSpills(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const wide = await page.getByRole("table").evaluateAll((tables) =>
    tables.flatMap((table) => {
      const container = table.parentElement;
      if (!container) throw new Error("table has no container");
      const excess =
        table.getBoundingClientRect().right -
        container.getBoundingClientRect().right;
      return excess > 0 ? [table.getAttribute("aria-label")] : [];
    }),
  );
  expect(wide).toEqual([]);

  // Fixed column widths can hide text spilling into the next cell.
  const spilling = await page.locator("th, td").evaluateAll((cells) =>
    cells
      .filter((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        const text = range.getBoundingClientRect();
        const style = getComputedStyle(cell);
        const box = cell.getBoundingClientRect();
        return (
          text.left < box.left + parseFloat(style.paddingLeft) - 1 ||
          text.right > box.right - parseFloat(style.paddingRight) + 1
        );
      })
      .map((cell) => cell.textContent),
  );
  expect(spilling).toEqual([]);

  const clipped = await page
    .getByRole("main")
    .locator("*")
    .evaluateAll((elements) =>
      elements
        .filter(
          (el) =>
            !(el instanceof SVGElement) &&
            !el.hasAttribute("data-scroll-x") &&
            el.scrollWidth > el.clientWidth + 1 &&
            getComputedStyle(el).display !== "inline",
        )
        .map((el) => el.textContent?.slice(0, 40)),
    );
  expect(clipped).toEqual([]);
}
