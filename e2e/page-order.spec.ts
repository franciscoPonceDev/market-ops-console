import { expect, test, type Page } from "@playwright/test";
import { expectNothingSpills, openDashboard } from "./helpers";

test("Germany's Top risks row is in view on load at 1440x900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDashboard(page);
  const row = page
    .getByRole("list", { name: "Top risks" })
    .getByRole("listitem")
    .filter({ hasText: "Germany" });
  await expect(row).toBeInViewport({ ratio: 1 });
});

test("at 390px the Assistant link brings the assistant into view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDashboard(page);
  const link = page.getByRole("link", { name: "Assistant", exact: true });
  await expect(link).toBeVisible();
  await expect(page.getByRole("complementary")).not.toBeInViewport();
  await link.click();
  await expect(page.getByRole("complementary")).toBeInViewport();
  await expect(page.getByRole("complementary")).toBeFocused();
});

test("at 1024px the Assistant link is hidden", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await openDashboard(page);
  await expect(
    page.getByRole("link", { name: "Assistant", exact: true }),
  ).toBeHidden();
});

const revenueTop = (page: Page) =>
  page
    .locator("p", { hasText: /^Revenue$/ })
    .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);

test("a live message arriving doesn't move the key figures", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-06-01T08:00:00") });
  await openDashboard(page, "/?market=de&period=2026-05");
  await page.clock.pauseAt(new Date("2026-06-01T08:05:00"));
  const settle = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const flush = async () => {
    for (let step = 0; step < 4; step++) {
      await settle(50);
      await page.clock.runFor(50);
    }
  };
  const answered = page.waitForResponse(
    (res) => new URL(res.url()).pathname === "/api/live",
  );
  await page.getByRole("button", { name: "Go live" }).click();
  await answered;
  await flush();
  const before = await revenueTop(page);
  const status = page.getByTestId("live-status");
  let sawMessage = false;
  for (let tick = 0; tick < 6; tick++) {
    const next = page.waitForResponse(
      (res) => new URL(res.url()).pathname === "/api/live",
    );
    await page.clock.runFor(5000);
    await next;
    await flush();
    if ((await status.textContent())?.trim()) sawMessage = true;
    expect(await revenueTop(page)).toBe(before);
  }
  expect(sawMessage).toBe(true);
});

test("United Kingdom and its alert flag share a line at 1280px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDashboard(page);
  // The columns are fixed, so nothing spills with or without flags.
  await expectNothingSpills(page);
  // A rule every market breaches, so every row has its flag.
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Edit rules");
  await press("Add rule");
  await page.getByLabel("Threshold (%)").fill("200");
  await press("Save rules");
  await expect(page.getByText("Alert rules saved.")).toBeVisible();
  const cell = page
    .getByRole("table", { name: "Europe" })
    .getByRole("rowheader", { name: /United Kingdom/ });
  await expect(cell).toBeVisible();
  const [link, flag] = await Promise.all([
    cell.getByRole("link").boundingBox(),
    cell.getByRole("img").boundingBox(),
  ]);
  if (!link || !flag) throw new Error("no link or flag");
  expect(
    Math.abs(link.y + link.height / 2 - (flag.y + flag.height / 2)),
  ).toBeLessThan(link.height / 2);
});
