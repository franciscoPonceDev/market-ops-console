import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, openDashboard } from "./helpers";

const composer = (page: Page) =>
  page.getByRole("textbox", { name: "Ask about the portfolio" });

async function ask(page: Page, question: string) {
  await composer(page).fill(question);
  await composer(page).press("Enter");
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
}

const historyButton = (page: Page) =>
  page.getByRole("button", { name: "Chat history" });

test("a chat survives a reload, and is reopened and deleted by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDashboard(page);
  await ask(page, "Which markets are at risk?");
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();

  await page.reload();
  // A reload opens a new chat; the old one is one click away.
  await expect(
    page.getByRole("list", { name: "Suggested questions" }),
  ).toBeVisible();
  await historyButton(page).focus();
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { level: 3, name: "Chat history" });
  await expect(heading).toBeFocused();

  // Past New chat and Chat history, to the saved chat.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: /^Which markets are at risk/ }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 3, name: "Which markets are at risk?" }),
  ).toBeVisible();
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();

  await historyButton(page).focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Delete chat: Which markets are at risk?" })
    .press("Enter");
  await expect(page.getByText("No saved chats yet.")).toBeVisible();
  await expect(heading).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(page.getByRole("list", { name: "Saved chats" })).toBeVisible();
});

test.describe("axe on the history view", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const [label, viewport] of [
      ["1280px", { width: 1280, height: 800 }],
      ["320px", { width: 320, height: 800 }],
    ] as const) {
      test(`${scheme}, ${label}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize(viewport);
        await openDashboard(page);
        await ask(page, "Which markets are at risk?");
        await historyButton(page).click();
        await expect(
          page.getByRole("list", { name: "Saved chats" }),
        ).toBeVisible();
        const noOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        );
        expect(noOverflow).toBe(true);
        await page.getByRole("button", { name: "Delete all" }).click();
        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
