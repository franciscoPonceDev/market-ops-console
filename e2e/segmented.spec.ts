import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

test.describe("segmented controls", () => {
  test("are still a radio group: a click selects, arrow keys move the choice", async ({
    page,
  }) => {
    await openDashboard(page);
    const view = page.getByRole("group", { name: "View" });
    const executive = view.getByRole("radio", { name: "Executive" });
    const analyst = view.getByRole("radio", { name: "Analyst" });

    await analyst.check();
    await expect(analyst).toBeChecked();
    await expect(page).toHaveURL(/mode=analyst/);

    await analyst.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(executive).toBeChecked();
    await expect(executive).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(analyst).toBeChecked();
  });

  test("the selected segment is distinguishable in forced colours", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openDashboard(page);
    const view = page.getByRole("group", { name: "View" });
    const look = (name: string) =>
      view
        .locator("label", { has: page.getByRole("radio", { name }) })
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            background: style.backgroundColor,
            border: style.borderTopColor,
            borderWidth: style.borderTopWidth,
          };
        });
    const selected = await look("Executive");
    const other = await look("Analyst");
    expect(selected.background).not.toBe(other.background);
    expect(selected.border).not.toBe(other.border);
    expect(parseFloat(selected.borderWidth)).toBeGreaterThan(0);
  });
});
