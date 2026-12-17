import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

test("Back still works after the Assistant link on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openDashboard(page);
  const title = page.getByRole("heading", { level: 2 }).first();
  const before = (await title.textContent()) ?? "";

  await page.getByRole("link", { name: "Assistant", exact: true }).click();
  const assistant = page.getByRole("complementary", { name: "Assistant" });
  await expect(assistant).toBeFocused();
  await expect(assistant).toBeInViewport();

  await page
    .getByRole("main")
    .getByRole("link", { name: "Germany" })
    .first()
    .click();
  await expect(title).toContainText("Germany");
  await page.goBack();
  await expect(title).toHaveText(before);
});
