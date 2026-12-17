import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, expectNothingSpills, openDashboard } from "./helpers";

const breaching = (page: Page) => page.getByRole("list", { name: "Alerts" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const threshold = (page: Page) => page.getByLabel("Threshold (%)");

/** Germany's own row of the Europe card. */
const germany = (page: Page) =>
  page
    .getByRole("table", { name: "Europe" })
    .getByRole("row", { name: /Germany/ });

/** A rule every market breaches: everything is under 200% of forecast. */
async function addCatchAll(page: Page) {
  await button(page, "Edit rules").click();
  await button(page, "Add rule").click();
  await threshold(page).fill("200");
}

test("a saved rule flags markets and survives a reload", async ({ page }) => {
  await openDashboard(page);
  await addCatchAll(page);
  await button(page, "Save rules").click();
  await expect(page.getByText("Alert rules saved.")).toBeVisible();
  await expect(germany(page)).toContainText("Warning alert");

  await page.reload();
  await expect(breaching(page)).toContainText("Germany");
  await expect(germany(page)).toContainText("Warning alert");
});

test("a failed save rolls the flags back and keeps the edits", async ({
  page,
}) => {
  await openDashboard(page);
  await addCatchAll(page);
  await page.getByLabel("Make this save fail (demo)").check();
  await button(page, "Save rules").click();
  await expect(
    page.getByRole("alert").filter({ hasText: "save" }),
  ).toContainText("Couldn’t save.");
  await expect(page.getByText("No alert rules yet.")).toBeVisible();
  await expect(germany(page)).not.toContainText("alert");
  await expect(threshold(page)).toHaveValue("200");
});

test("works by keyboard alone", async ({ page }) => {
  await openDashboard(page);
  await button(page, "Edit rules").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(button(page, "Add rule")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Measure")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(threshold(page)).toBeFocused();
  await page.keyboard.type("200");
  await page.keyboard.press("Enter");
  await expect(breaching(page)).toContainText("Germany");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`fits at 320px and passes axe, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 800 });
    await openDashboard(page);
    await addCatchAll(page);
    await button(page, "Save rules").click();
    await expect(germany(page)).toContainText("Warning alert");
    await threshold(page).fill("");
    await button(page, "Save rules").click();
    await expect(page.getByText("Enter a number.")).toBeVisible();
    await button(page, "View map as table").click();
    await expectNothingSpills(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(AXE_TAGS)
      .analyze();
    expect(violations).toEqual([]);
  });
}

test("saving and dismissing by keyboard keep their place", async ({ page }) => {
  await openDashboard(page);
  await addCatchAll(page);
  await button(page, "Save rules").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Alert rules saved.")).toBeVisible();
  await expect(button(page, "Save rules")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Dismiss")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Edit rules")).toBeFocused();
});

test("the save message is in view and never covers Save", async ({ page }) => {
  await openDashboard(page);
  await addCatchAll(page);
  const save = button(page, "Save rules");
  // Put Save at the very bottom of the window.
  await save.evaluate((element) => element.scrollIntoView({ block: "end" }));
  await save.click();
  const message = page.getByText("Alert rules saved.");
  await expect(message).toBeInViewport({ ratio: 1 });
  const top = (await message.boundingBox())?.y ?? 0;
  const box = await save.boundingBox();
  expect(top).toBeGreaterThanOrEqual((box?.y ?? 0) + (box?.height ?? 0));
});
