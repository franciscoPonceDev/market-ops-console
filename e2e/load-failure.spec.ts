import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

test("when the table's code can't be downloaded, only its card fails, with Reload page", async ({
  page,
}) => {
  await openDashboard(page);
  // From here on, no new code is served: the table's chunk is still on the server, as the page left it.
  await page.route("**/_next/static/**", (route) => route.abort());

  await page.getByRole("radio", { name: "Analyst" }).check();

  const failed = page.getByRole("alert").filter({
    hasText: "Couldn't show this card.",
  });
  await expect(failed).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Figures by month" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload page" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);

  // The rest of the page and the chat still work.
  await expect(
    page.getByRole("heading", { level: 3, name: "Alerts" }),
  ).toBeVisible();
  const composer = page.getByRole("textbox", {
    name: "Ask about the portfolio",
  });
  await composer.fill("Which markets are at risk?");
  await composer.press("Enter");
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();

  // Reload page brings the code back.
  await page.unroute("**/_next/static/**");
  await page.getByRole("button", { name: "Reload page" }).click();
  await expect(
    page.getByRole("table", { name: "Figures by month" }),
  ).toBeVisible();
});
