import { expect, test, type Page } from "@playwright/test";
import { interceptChunk } from "./helpers";

/** Recharts' own class name finds the drawings' code. */
const holdChartCode = (page: Page, hold: () => Promise<"fail" | "load">) =>
  interceptChunk(page, "recharts-wrapper", hold);

const fail = async () => "fail" as const;

/** The radar's drawing loads only near the screen. */
const showCompare = (page: Page) =>
  page
    .getByRole("heading", { level: 3, name: "Compare" })
    .scrollIntoViewIfNeeded();

// Other code can still be on its way when a test ends.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

test("when the revenue drawing can't be downloaded, only it fails: the legend and table still work", async ({
  page,
}) => {
  await holdChartCode(page, fail);
  const reported = page.waitForResponse("**/api/errors");
  await page.goto("/?market=de");

  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Couldn't show the revenue chart." }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: /^Revenue, Germany/ })
      .getByRole("button", { name: "Reload page" }),
  ).toBeVisible();
  await expect(page.getByRole("list", { name: "Legend" })).toBeVisible();
  await expect(page.getByTestId("chart-caption")).toBeVisible();
  await page.getByRole("button", { name: "View as table" }).click();
  await expect(page.getByRole("table", { name: /Revenue/ })).toBeVisible();
  expect((await reported).status()).toBe(204);
  // The rest of the page is still there.
  await expect(
    page.getByRole("heading", { level: 3, name: "Alerts" }),
  ).toBeVisible();
});

test("when the radar drawing can't be downloaded, only it fails: the controls and table still work", async ({
  page,
}) => {
  await holdChartCode(page, fail);
  await page.goto("/?compare=de,gb");
  await showCompare(page);

  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Couldn't show the radar chart." }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Show figures for" })
    .getByRole("radio", { name: "Share" })
    .check();
  await expect(page.getByTestId("radar-caption")).toContainText("Share");
  await page.getByRole("button", { name: "View comparison as table" }).click();
  await expect(
    page.getByRole("table", { name: /Markets compared/ }),
  ).toBeVisible();
});

/** Where `locator` sits on the page, so a shift shows up as a change. */
const top = (locator: ReturnType<Page["locator"]>) =>
  // With the scroll added: the browser scrolls by itself to hide a shift above the screen.
  locator.evaluate(
    (element) => element.getBoundingClientRect().top + window.scrollY,
  );

for (const { name, url, show, after, drawn } of [
  {
    name: "revenue",
    url: "/?market=de",
    show: async () => {},
    after: (page: Page) => page.getByTestId("chart-caption"),
    drawn: (page: Page) => page.getByRole("button", { name: /^May 2026:/ }),
  },
  {
    name: "radar",
    url: "/?compare=de,gb",
    show: showCompare,
    after: (page: Page) =>
      page.getByRole("button", { name: "View comparison as table" }),
    drawn: (page: Page) => page.locator(".recharts-wrapper"),
  },
]) {
  test(`the ${name} drawing arriving moves nothing below it`, async ({
    page,
  }) => {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await holdChartCode(page, async () => {
      await held;
      return "load";
    });
    await page.goto(url);
    await show(page);
    await expect(page.getByText("Loading chart…").first()).toBeVisible();
    const before = await top(after(page));

    release();
    await expect(drawn(page).first()).toBeVisible();
    await expect(page.getByText("Loading chart…")).toHaveCount(0);
    expect(await top(after(page))).toBe(before);
  });
}

test("when the map drawing can't be downloaded, only it fails: the colour control, legend and table still work", async ({
  page,
}) => {
  // The country shapes sit only in the map's code.
  await interceptChunk(page, "Tanzania", fail);
  await page.goto("/");
  // The map's drawing loads only near the screen.
  await page
    .getByRole("heading", { level: 3, name: "Markets map" })
    .scrollIntoViewIfNeeded();

  await expect(
    page.getByRole("alert").filter({ hasText: "Couldn't show the map." }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Colour by" })
    .getByRole("radio", { name: "MoM" })
    .check();
  await expect(page.getByRole("list", { name: "Colour key" })).toBeVisible();
  await page.getByRole("button", { name: "View map as table" }).click();
  await expect(page.getByRole("table", { name: /by market/ })).toBeVisible();
});
