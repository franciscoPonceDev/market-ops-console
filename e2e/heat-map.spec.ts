import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  AXE_TAGS,
  dashboardHeading,
  expectNothingSpills,
  openDashboard,
} from "./helpers";

const heatCard = (page: Page) =>
  page.getByRole("heading", { level: 3, name: "Heat map" });
const grid = (page: Page) =>
  page.getByRole("grid", { name: /by market and month$/ });
const picker = (page: Page) => page.getByRole("combobox", { name: "Period" });

/** Where things are in the grid's scroll box. */
function boxes(page: Page) {
  return page.evaluate(() => {
    const box = document.querySelector("[data-scroll-x]");
    const names = box?.querySelector("th[scope=row]");
    const current = box?.querySelector("[aria-current='true']");
    const active = document.activeElement?.closest("[data-cell]");
    const rect = (el: Element | null | undefined) =>
      el ? el.getBoundingClientRect() : null;
    return {
      box: rect(box),
      names: rect(names),
      current: rect(current),
      active: rect(active),
    };
  });
}

test("keyboard only: reach Germany in March 2026, open it, and Back shows the grid again", async ({
  page,
}) => {
  await openDashboard(page);
  const stop = page.locator("[data-cell][tabindex='0']");
  await expect(stop).toHaveAttribute("data-cell", "us 2026-05");
  for (let presses = 0; presses < 100; presses++) {
    if (await stop.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(stop).toBeFocused();
  const germany = page.locator("[data-cell='de 2026-03']");
  for (let presses = 0; presses < 13; presses++) {
    if (
      await germany.evaluate((el) =>
        el.closest("tr")?.contains(document.activeElement),
      )
    )
      break;
    await page.keyboard.press("ArrowDown");
  }
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(germany).toBeFocused();
  await expect(page.getByTestId("heat-caption")).toContainText(
    "Germany, Mar 2026: month on month −27.2%",
  );
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 2, name: "Germany, Mar 2026" }),
  ).toBeFocused();
  await expect(heatCard(page)).toHaveCount(0);

  await page.goBack();
  await expect(dashboardHeading(page)).toHaveText("Portfolio, May 2026");
  await expect(grid(page)).toBeVisible();
});

test("a deep link opens with the metric it names", async ({ page }) => {
  await openDashboard(page, "/?heat=yoy");
  await expect(
    page
      .getByRole("group", { name: "Change shown" })
      .getByRole("radio", { name: "YoY" }),
  ).toBeChecked();
  await expect(
    page.getByRole("grid", { name: "YoY by market and month" }),
  ).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 1280]) {
    test(`the heat map with its table open is axe clean and fits, ${scheme} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await openDashboard(page);
      await page
        .getByRole("button", { name: "View heat map as table" })
        .click();
      await expect(
        page.getByRole("table", { name: "MoM by month and market" }),
      ).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
      if (width === 320) await expectNothingSpills(page);
    });
  }
}

test("at 320px the page stays put and the selected month is in view, also after it changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openDashboard(page, "/?period=2024-09");
  await expect(grid(page)).toBeVisible();
  const inView = async () => {
    // The scroll is set after hydration.
    await expect
      .poll(async () => {
        const { box, names, current } = await boxes(page);
        if (!box || !names || !current) return false;
        return (
          current.left >= names.right - 1 && current.right <= box.right + 1
        );
      })
      .toBe(true);
  };
  await inView();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await picker(page).selectOption("2026-05");
  await expect(grid(page).locator("th[aria-current='true']")).toHaveText("May");
  await inView();
  await picker(page).selectOption("2025-01");
  await inView();
});

test("at 320px arrow keys never leave the focused cell under the names", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openDashboard(page);
  const stop = page.locator("[data-cell][tabindex='0']");
  await stop.focus();
  const clear = async () => {
    const { box, names, active } = await boxes(page);
    expect(box && names && active).toBeTruthy();
    expect(active?.left ?? 0).toBeGreaterThanOrEqual((names?.right ?? 0) - 1);
    expect(active?.right ?? 0).toBeLessThanOrEqual((box?.right ?? 0) + 1);
  };
  for (let presses = 0; presses < 23; presses++) {
    await page.keyboard.press("ArrowLeft");
    await clear();
  }
  await page.keyboard.press("Home");
  await clear();
  for (let presses = 0; presses < 23; presses++) {
    await page.keyboard.press("ArrowRight");
    await clear();
  }
  await page.keyboard.press("End");
  await clear();
});

test("the heat map key keeps its colours in forced colours", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openDashboard(page);
  const colours = await page
    .getByRole("list", { name: "Heat map key" })
    .locator("[data-step]")
    .evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    );
  expect(new Set(colours).size).toBe(7);
});

for (const [name, media] of [
  ["light", { colorScheme: "light" }],
  ["dark", { colorScheme: "dark" }],
  ["forced colours", { forcedColors: "active" }],
] as const) {
  test(`focus shows on a cell without data, ${name}`, async ({ page }) => {
    await page.emulateMedia(media);
    await openDashboard(page);
    const cell = page.locator("[data-cell='de 2024-06']");
    await expect(cell).toHaveAttribute("data-step", "none");
    // Arrive by keyboard from the next cell, so the focus ring applies.
    await page.locator("[data-cell='de 2024-07']").focus();
    const before = await cell.screenshot();
    await page.keyboard.press("ArrowLeft");
    await expect(cell).toBeFocused();
    const after = await cell.screenshot();
    expect(after.equals(before)).toBe(false);
  });
}

test("the table's months scroll under the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openDashboard(page);
  await page.getByRole("button", { name: "View heat map as table" }).click();
  const month = page
    .getByRole("table", { name: "MoM by month and market" })
    .getByRole("rowheader", { name: "Jan 2025" });
  const at = await month.evaluate((cell) => {
    window.scrollBy(0, cell.getBoundingClientRect().top - 10);
    const { left, top, width, height } = cell.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return { top, inHeader: hit?.closest("header") != null };
  });
  expect(at.top).toBeLessThan(30);
  expect(at.inHeader).toBe(true);
});

test("arrow keys keep the caption on the focused cell with the pointer at rest over the grid", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openDashboard(page);
  const caption = page.getByTestId("heat-caption");
  const japan = page.locator("[data-cell='jp 2026-03']");
  await japan.hover();
  await expect(caption).toContainText("Japan, Mar 2026");
  await page.locator("[data-cell][tabindex='0']").focus();
  for (let presses = 0; presses < 12; presses++)
    await page.keyboard.press("ArrowLeft");
  await expect(page.locator("[data-cell='us 2025-05']")).toBeFocused();
  // The browser looks again at what is under the pointer a moment after a scroll.
  await page.waitForTimeout(300);
  await expect(caption).toContainText("United States, May 2025");

  // Moving the pointer gives it the caption back.
  const box = await grid(page).boundingBox();
  await page.mouse.move(250, (box?.y ?? 0) + (box?.height ?? 0) - 10);
  await expect(caption).toContainText("Mexico");
});
