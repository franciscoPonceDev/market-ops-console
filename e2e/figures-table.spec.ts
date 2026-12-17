import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

// Show the scrollbars a headed browser shows; headless hides them.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

test("at 1280px the figures table has no sideways scroll and Vs forecast is fully visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDashboard(page, "/?mode=analyst");
  const box = page.getByRole("region", {
    name: "Figures by month, scrollable",
  });
  await expect(box).toBeVisible();
  const sideways = await box.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
  const vs = page.getByRole("columnheader", { name: /Vs forecast/ });
  const [cell, frame] = await Promise.all([
    vs.boundingBox(),
    box.boundingBox(),
  ]);
  if (!cell || !frame) throw new Error("no boxes");
  expect(cell.x).toBeGreaterThanOrEqual(frame.x);
  expect(cell.x + cell.width).toBeLessThanOrEqual(frame.x + frame.width);
});

test("the sticky header overlaps the top of the scroll box by a pixel, so rows can't show through its anti-aliased edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDashboard(page, "/?mode=analyst");
  const box = page.getByRole("region", {
    name: "Figures by month, scrollable",
  });
  await box.scrollIntoViewIfNeeded();
  await box.evaluate((el) => {
    el.scrollTop = 700;
  });
  const overlap = await box.evaluate((el) => {
    const head = el.querySelector("thead th");
    if (!head) throw new Error("no header");
    // The scrollport starts inside the border.
    const port = el.getBoundingClientRect().top + el.clientTop;
    return port - head.getBoundingClientRect().top;
  });
  expect(overlap).toBeGreaterThanOrEqual(1);
});

test("at 1280px the table fits with a classic scrollbar on the page and in the box", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDashboard(page, "/?mode=analyst");
  const box = page.getByRole("region", {
    name: "Figures by month, scrollable",
  });
  await expect(box).toBeVisible();
  const { natural, room } = await box.evaluate((el) => {
    const table = el.querySelector("table");
    if (!table) throw new Error("no table");
    const before = table.style.width;
    // Its natural width is what its columns need, not what the box gives it.
    table.style.width = "max-content";
    const natural = table.getBoundingClientRect().width;
    table.style.width = before;
    // The box's borders, and its own vertical scrollbar.
    return { natural, room: el.getBoundingClientRect().width - 2 - 17 };
  });
  expect(natural).toBeLessThanOrEqual(room - 8);
  // Nothing scrolls sideways, and no cell's text runs into the next one.
  expect(
    await box.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(0);
  const spilling = await box.locator("th, td").evaluateAll((cells) =>
    cells
      .filter((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        const text = range.getBoundingClientRect();
        const box = cell.getBoundingClientRect();
        return text.left < box.left - 1 || text.right > box.right + 1;
      })
      .map((cell) => cell.textContent),
  );
  expect(spilling).toEqual([]);
});

test("the figures table is one tab stop, with arrow keys between rows", async ({
  page,
}) => {
  await openDashboard(page, "/?mode=analyst");
  const table = page.getByRole("table", { name: "Figures by month" });
  const stops = table.locator('a[tabindex="0"]');
  await expect(stops).toHaveCount(1);

  await stops.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const third = page.locator(":focus");
  await expect(third).toHaveAttribute("data-row", /.+/);
  await expect(stops).toHaveCount(1);
  await expect(stops).toBeFocused();

  // End draws and focuses the last row, which was never in the window.
  await page.keyboard.press("End");
  await expect(stops).toBeFocused();
  await expect(stops).toHaveAttribute("aria-label", /Jun 2024$/);
  await expect(stops).toBeInViewport();

  // Tab leaves forwards; coming back lands on the same row.
  await page.keyboard.press("Tab");
  await expect(table.locator("a:focus")).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");
  await expect(stops).toBeFocused();
});
