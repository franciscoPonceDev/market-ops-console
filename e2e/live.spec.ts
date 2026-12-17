import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  AXE_TAGS,
  dashboardHeading,
  expectNothingSpills,
  openDashboard,
} from "./helpers";

const settle = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const FIVE_SECONDS = 5000;
const isLive = (url: string) => new URL(url).pathname === "/api/live";

/** React Query hands results to React from a timer, so after an answer the clock has to move a little, a few times, for the page to show it. */
async function flush(page: Page) {
  for (let step = 0; step < 4; step++) {
    await settle(50);
    await page.clock.runFor(50);
  }
}

/** Opens the page with a clock that only moves when the test says so. */
async function openLive(page: Page, url: string) {
  await page.clock.install({ time: new Date("2026-06-01T08:00:00") });
  // An earlier page of the same test may have left it paused.
  await page.clock.resume();
  await openDashboard(page, url);
  await page.clock.pauseAt(new Date("2026-06-01T08:05:00"));
}

/** Presses Go live and waits for the first figures. */
async function goLive(page: Page) {
  const answered = page.waitForResponse((res) => isLive(res.url()));
  await page.getByRole("button", { name: "Go live" }).click();
  await answered;
  await flush(page);
}

/** Lets 5 seconds pass and waits for the answer to the poll it triggers. */
async function nextTick(page: Page) {
  const answered = page.waitForResponse((res) => isLive(res.url()));
  await page.clock.runFor(FIVE_SECONDS);
  await answered;
  await flush(page);
}

const revenue = (page: Page) =>
  page
    .locator("p", { hasText: /^Revenue$/ })
    .locator("xpath=following-sibling::p[1]");

const risers = (page: Page) =>
  page.getByRole("heading", { level: 3, name: "Biggest risers" }).locator("..");

test("figures change, the URL stays, and Pause holds them", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => isLive(req.url()) && requests.push(req.url()));
  await openLive(page, "/?market=de&period=2026-05");
  await expect(revenue(page)).toHaveText("$1.68M");
  const url = page.url();

  await goLive(page);
  await expect(revenue(page)).toHaveText("$1.67M");
  expect(page.url()).toBe(url);

  await page.getByRole("button", { name: "Pause" }).click();
  const asked = requests.length;
  await page.clock.runFor(FIVE_SECONDS * 3);
  await settle(300);
  expect(requests).toHaveLength(asked);
  await expect(revenue(page)).toHaveText("$1.67M");
  expect(page.url()).toBe(url);
});

test("a focused link keeps focus when the list is re-ranked", async ({
  page,
}) => {
  await openLive(page, "/");
  await goLive(page);
  // Ticks 2, 3 and 4. From tick 4 to 5 the model's own order of the risers changes.
  for (let tick = 2; tick <= 4; tick++) await nextTick(page);
  const links = risers(page).getByRole("link");
  const before = await links.allTextContents();
  const moving = risers(page).getByRole("link", { name: before[1] });
  await moving.focus();
  await expect(moving).toBeFocused();

  await nextTick(page);
  await expect.poll(() => links.allTextContents()).not.toEqual(before);
  expect(new Set(await links.allTextContents())).toEqual(new Set(before));
  await expect(
    risers(page).getByRole("link", { name: before[1] }),
  ).toBeFocused();
});

test("focus goes to the view heading when a tick removes the focused link", async ({
  page,
}) => {
  await openLive(page, "/");
  await goLive(page);
  const last = risers(page).getByRole("link").last();
  const href = await last.getAttribute("href");
  const marketId = new URLSearchParams(href?.split("?")[1]).get("market");
  expect(marketId).toBeTruthy();
  const name = (await last.textContent()) ?? "";
  await last.focus();
  await expect(last).toBeFocused();

  // The next answer halves that market's revenue, so it leaves the top three.
  await page.route("**/api/live?*", async (route) => {
    const response = await route.fetch();
    const update = await response.json();
    for (const row of update.rows)
      if (row.marketId === marketId) row.actual = Math.round(row.actual / 2);
    await route.fulfill({ response, json: update });
  });
  await nextTick(page);
  await expect(risers(page).getByRole("link", { name })).toHaveCount(0);
  await expect(dashboardHeading(page)).toBeFocused();
});

for (const scheme of ["light", "dark"] as const) {
  for (const state of ["live", "paused"] as const) {
    test(`is axe clean while ${state}, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openLive(page, "/?market=de&period=2026-05");
      await goLive(page);
      await expect(revenue(page)).toHaveText("$1.67M");
      if (state === "paused")
        await page.getByRole("button", { name: "Pause" }).click();
      // Axe waits on timers, which the paused clock would never fire.
      await page.clock.resume();
      const results = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("nothing spills at 320px while live", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openLive(page, "/");
  await goLive(page);
  await nextTick(page);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expectNothingSpills(page);
});

test("the tint fades under normal motion and does not animate under reduced motion", async ({
  page,
}) => {
  const tint = (p: Page) => revenue(p).locator("xpath=../span[@data-tint]");
  await openLive(page, "/?market=de&period=2026-05");
  await goLive(page);
  await expect(tint(page)).toHaveCount(1);
  await expect
    .poll(() =>
      tint(page).evaluate((el) => getComputedStyle(el).animationDuration),
    )
    .toBe("1.2s");

  const calm = await page.context().newPage();
  await calm.emulateMedia({ reducedMotion: "reduce" });
  await openLive(calm, "/?market=de&period=2026-05");
  await goLive(calm);
  await expect(tint(calm)).toHaveCount(1);
  expect(
    await tint(calm).evaluate((el) => getComputedStyle(el).animationDuration),
  ).toBe("0s");
  expect(await tint(calm).evaluate((el) => getComputedStyle(el).opacity)).toBe(
    "0",
  );
});
