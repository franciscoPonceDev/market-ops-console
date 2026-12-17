import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, dashboardHeading, openDashboard } from "./helpers";

const palette = (page: Page) =>
  page.getByRole("dialog", { name: "Command palette" });
const search = (page: Page) =>
  palette(page).getByRole("combobox", { name: /search places/i });
const conversation = (page: Page) =>
  page.getByRole("region", { name: "Conversation" });

async function openPalette(page: Page) {
  await page.keyboard.press("Control+k");
  await expect(search(page)).toBeFocused();
}

test("the keyboard alone jumps to a market", async ({ page }) => {
  await openDashboard(page, "/?period=2026-03");
  await openPalette(page);
  await page.keyboard.type("germany");
  await page.keyboard.press("Enter");
  await expect(palette(page)).toBeHidden();
  await expect(page).toHaveURL(/market=de/);
  await expect(page).toHaveURL(/period=2026-03/);
  await expect(dashboardHeading(page)).toHaveText("Germany, Mar 2026");
  await expect(dashboardHeading(page)).toBeFocused();
});

test("the arrows move the highlight, and Escape returns focus", async ({
  page,
}) => {
  await openDashboard(page);
  const button = page.getByRole("button", { name: "Search markets" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(search(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const selected = palette(page).getByRole("option", { selected: true });
  await expect(selected).toHaveText("North America");
  await expect(search(page)).toHaveAttribute(
    "aria-activedescendant",
    (await selected.getAttribute("id")) ?? "missing",
  );
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

for (const width of [1280, 320]) {
  test(`asking with the panel collapsed streams an answer at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openDashboard(page);
    await page.getByRole("button", { name: "Collapse assistant" }).click();
    await openPalette(page);
    await page.keyboard.type("Which markets are at risk?");
    await page.keyboard.press("Enter");
    await expect(conversation(page)).toBeFocused();
    await expect(conversation(page)).toBeInViewport();
    await expect(conversation(page)).toContainText("Three markets", {
      timeout: 15_000,
    });
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`the open palette has no axe violations, ${scheme} at ${width}px`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 700 });
      await openDashboard(page);
      await openPalette(page);
      const scan = () => new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect((await scan()).violations).toEqual([]);
      await page.keyboard.type("zzz");
      await expect(palette(page).getByRole("status")).toContainText(
        "No matches",
      );
      expect((await scan()).violations).toEqual([]);
    });
  }
}

test("Escape leaves a scrolled page where it was", async ({ page }) => {
  await openDashboard(page);
  await page.getByRole("heading", { name: "Heat map" }).waitFor();
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 1200);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(800);
  const before = await page.evaluate(() => window.scrollY);
  await openPalette(page);
  await page.keyboard.press("Escape");
  await expect(palette(page)).toBeHidden();
  await expect(dashboardHeading(page)).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("a follow-up question is in view on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openDashboard(page);
  const ask = async (question: string) => {
    await openPalette(page);
    await page.keyboard.type(question);
    await page.keyboard.press("Enter");
    await expect(palette(page)).toBeHidden();
  };
  const answers = conversation(page).getByText("Three markets");
  for (const count of [1, 2]) {
    await ask("Which markets are at risk?");
    await expect(answers).toHaveCount(count, { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Stop" })).toBeHidden({
      timeout: 15_000,
    });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await ask("Why is Germany down?");
  await expect(
    conversation(page).getByRole("heading", { name: "Why is Germany down?" }),
  ).toBeInViewport();
});

/** Lets a test hold back or fail the palette's own chunk. */
async function interceptPaletteChunk(
  page: Page,
  onChunk: () => Promise<"fail" | "load">,
) {
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const response = await route.fetch();
    if (!(await response.text()).includes("cmdk-input"))
      return route.fulfill({ response });
    return (await onChunk()) === "fail"
      ? route.abort()
      : route.fulfill({ response });
  });
}

test("says so when the palette can't load, and opens only when asked again", async ({
  page,
}) => {
  let outcome: "fail" | "load" = "fail";
  let loads = 0;
  await interceptPaletteChunk(page, () => {
    if (outcome === "load") loads++;
    return Promise.resolve(outcome);
  });
  await openDashboard(page);
  const button = page.getByRole("button", { name: "Search markets" });
  await button.click();
  const message = page.getByText("Search couldn't load.");
  await expect(message).toBeVisible();

  outcome = "load";
  await page.mouse.move(0, 400);
  await button.hover();
  await expect.poll(() => loads).toBe(1);
  await page.waitForTimeout(300);
  await expect(palette(page)).toBeHidden();
  await button.click();
  await expect(search(page)).toBeFocused();
  await expect(message).toBeHidden();
});

test("Escape cancels a palette that is still loading", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await interceptPaletteChunk(page, () => held.then(() => "load" as const));
  await openDashboard(page);
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  release();
  await page.waitForTimeout(500);
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
});
