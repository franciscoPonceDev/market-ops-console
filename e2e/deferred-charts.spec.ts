import { expect, test, type Page } from "@playwright/test";
import { dashboardHeading } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

/** Opens the page on a phone and counts the downloads of Recharts and of the map's shapes, each found by a name only it holds. */
async function openOnPhone(page: Page) {
  const loaded = { charts: 0, map: 0 };
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes("recharts-wrapper")) loaded.charts++;
    if (body.includes("Tanzania")) loaded.map++;
  });
  await page.goto("/");
  await expect(dashboardHeading(page)).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Compare" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  return loaded;
}

test("a phone downloads the charts and the map only on the way to them, and nothing moves", async ({
  page,
}) => {
  const loaded = await openOnPhone(page);
  expect(loaded).toEqual({ charts: 0, map: 0 });
  const height = () =>
    page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();

  await page.mouse.wheel(0, 300);
  await expect(
    page.getByRole("button", { name: /^May 2026: actual/ }),
  ).toBeVisible();
  await expect.poll(() => loaded.charts).toBeGreaterThan(0);
  expect(loaded.map).toBe(0);

  await page
    .getByRole("heading", { name: "Markets map" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator("svg[data-panel]")).toHaveCount(2);
  await expect.poll(() => loaded.map).toBeGreaterThan(0);
  expect(await height()).toBe(before);
});

test("the first key press brings the charts, so Tab reaches the months", async ({
  page,
}) => {
  await openOnPhone(page);
  await expect(page.getByText("Loading chart…").first()).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: /^May 2026: actual/ }),
  ).toBeAttached();
  await expect(page.getByText("Loading chart…")).toHaveCount(0);
});
