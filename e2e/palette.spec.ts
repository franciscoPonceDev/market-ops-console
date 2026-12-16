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

  test(`the open palette has no axe violations at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openDashboard(page);
    await openPalette(page);
    const scan = () => new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect((await scan()).violations).toEqual([]);
    await page.keyboard.type("zzz");
    await expect(palette(page).getByRole("status")).toContainText("No matches");
    expect((await scan()).violations).toEqual([]);
  });
}
