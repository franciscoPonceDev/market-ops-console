import { expect, test, type Page } from "@playwright/test";
import { dashboardHeading, openDashboard } from "./helpers";

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name });
const picker = (page: Page) => page.getByRole("combobox", { name: "Period" });

async function askAtRisk(page: Page) {
  const composer = page.getByRole("textbox", {
    name: "Ask about the portfolio",
  });
  await composer.fill("Which markets are at risk?");
  await composer.press("Enter");
  await expect(
    page.getByRole("list", { name: "From the dataset" }).getByRole("listitem"),
  ).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
}

test("a deep link shows its view and period", async ({ page }) => {
  await openDashboard(page, "/?market=de&period=2026-03");
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();
  await expect(picker(page)).toHaveValue("2026-03");
});

test("a citation changes the view without losing the chat, and Back returns", async ({
  page,
}) => {
  await openDashboard(page);
  await expect(heading(page, "Portfolio, May 2026")).toBeVisible();
  await askAtRisk(page);

  await page.getByRole("link", { name: /Germany · Mar 2026/ }).click();
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();
  await expect(picker(page)).toHaveValue("2026-03");
  await expect(
    page.getByRole("heading", { level: 3, name: "Which markets are at risk?" }),
  ).toBeVisible();

  await page.goBack();
  await expect(heading(page, "Portfolio, May 2026")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Which markets are at risk?" }),
  ).toBeVisible();
});

test("changing the period and at once clicking a citation lands on the citation and stays", async ({
  page,
}) => {
  await openDashboard(page);
  await askAtRisk(page);

  await picker(page).selectOption("2026-04");
  await page.getByRole("link", { name: /Germany · Mar 2026/ }).click();
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();
  await expect(page).toHaveURL(/\?market=de&period=2026-03$/);
  // A stale write from the picker would land after the click.
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\?market=de&period=2026-03$/);
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();
  await expect(picker(page)).toHaveValue("2026-03");
});

test("a citation opened in a new tab keeps the mode chosen after the answer", async ({
  page,
  context,
}) => {
  await openDashboard(page);
  await askAtRisk(page);
  await page.getByRole("radio", { name: "Analyst" }).check();
  await expect(
    page.getByText("Prior year", { exact: true }).first(),
  ).toBeVisible();
  const link = page.getByRole("link", { name: /Germany · Mar 2026/ });
  await expect(link).toHaveAttribute("href", /mode=analyst/);

  const opened = context.waitForEvent("page");
  await link.click({ modifiers: ["ControlOrMeta"] });
  const tab = await opened;
  await expect(heading(tab, "Germany, Mar 2026")).toBeVisible();
  await expect(tab.getByRole("radio", { name: "Analyst" })).toBeChecked();
});

test("keyboard only: a breadcrumb link goes up and focus moves to the view heading", async ({
  page,
}) => {
  await openDashboard(page, "/?market=de&product=veltrix&period=2026-03");
  await tabTo(page, "Europe");
  await page.keyboard.press("Enter");
  await expect(heading(page, "Europe, Mar 2026")).toBeVisible();
  await expect(page).toHaveURL(/\?region=eu&period=2026-03$/);
  await expect(dashboardHeading(page)).toBeFocused();
});

test("Back returns through each step", async ({ page }) => {
  await openDashboard(page);
  await askAtRisk(page);

  await picker(page).selectOption("2026-04");
  await expect(heading(page, "Portfolio, Apr 2026")).toBeVisible();
  await page.getByRole("link", { name: /Germany · Mar 2026/ }).click();
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();

  await page.goBack();
  await expect(heading(page, "Portfolio, Apr 2026")).toBeVisible();
  await expect(picker(page)).toHaveValue("2026-04");
  await page.goBack();
  await expect(heading(page, "Portfolio, May 2026")).toBeVisible();
  await expect(dashboardHeading(page)).toHaveCount(1);
});

/** Presses Tab until the link has focus, so a mouse is never needed. */
async function tabTo(page: Page, name: string) {
  const link = page
    .getByRole("main")
    .getByRole("link", { name, exact: true })
    .first();
  for (let presses = 0; presses < 40; presses++) {
    if (await link.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached "${name}"`);
}

test("keyboard only: drill to a product, then Back and Forward through each step", async ({
  page,
}) => {
  await openDashboard(page);
  const steps = [
    {
      link: "Europe",
      title: "Europe, May 2026",
      url: /\?region=eu&period=2026-05$/,
    },
    {
      link: "Germany",
      title: "Germany, May 2026",
      url: /\?market=de&period=2026-05$/,
    },
    {
      link: "Veltrix",
      title: "Veltrix in Germany, May 2026",
      url: /\?market=de&product=veltrix&period=2026-05$/,
    },
  ];
  for (const { link, title, url } of steps) {
    await tabTo(page, link);
    await page.keyboard.press("Enter");
    await expect(heading(page, title)).toBeVisible();
    await expect(page).toHaveURL(url);
  }

  for (const { title, url } of [
    steps[1],
    steps[0],
    { title: "Portfolio, May 2026", url: /\/$/ },
  ].flatMap((step) => (step ? [step] : []))) {
    await page.goBack();
    await expect(heading(page, title)).toBeVisible();
    await expect(page).toHaveURL(url);
  }
  for (const { title, url } of steps) {
    await page.goForward();
    await expect(heading(page, title)).toBeVisible();
    await expect(page).toHaveURL(url);
  }
});

const citation = (page: Page) =>
  page.getByRole("link", { name: /Germany · Mar 2026/ });
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const inView = (page: Page, locator: ReturnType<Page["locator"]>) =>
  locator.evaluate(
    (el) =>
      el.getBoundingClientRect().top >= 0 &&
      el.getBoundingClientRect().bottom <= window.innerHeight,
  );

test.describe("scrolling and focus after a link click", () => {
  test("at 1280px a citation click scrolls the view heading below the sticky header and leaves focus on the link", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await openDashboard(page);
    await askAtRisk(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => scrollY(page)).toBeGreaterThan(100);

    await citation(page).click();
    const title = heading(page, "Germany, Mar 2026");
    await expect(title).toBeVisible();
    await expect.poll(() => scrollY(page)).toBeLessThan(100);
    const header = await page.getByRole("banner").boundingBox();
    const box = await title.boundingBox();
    if (!header || !box) throw new Error("no boxes");
    expect(box.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(await inView(page, title)).toBe(true);
    await expect(citation(page)).toBeFocused();
  });

  test("the period picker never asks the page to scroll", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await openDashboard(page);
    // The browser may shift the page itself when content above grows; this checks the app never requests a scroll.
    await page.evaluate(() => {
      const calls: string[] = [];
      Object.assign(window, { scrollCalls: calls });
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (...args) {
        calls.push("scrollIntoView");
        return original.apply(this, args);
      };
    });
    await picker(page).selectOption("2026-04");
    await expect(heading(page, "Portfolio, Apr 2026")).toBeVisible();
    expect(
      await page.evaluate(() => Reflect.get(window, "scrollCalls")),
    ).toEqual([]);
  });

  test("at 320px a citation click brings the view heading into view and focuses it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openDashboard(page);
    await askAtRisk(page);
    await citation(page).click();
    const title = heading(page, "Germany, Mar 2026");
    await expect(title).toBeVisible();
    await expect(title).toBeFocused();
    expect(await inView(page, title)).toBe(true);
  });
});

test("the tab's title names the view, and follows Back", async ({ page }) => {
  await openDashboard(page, "/?market=de&period=2026-03");
  await expect(page).toHaveTitle(
    "Germany, Mar 2026 · Market Operations Console",
  );
  // One title only, so Next's own can't win.
  await expect(page.locator("head title")).toHaveCount(1);

  await page.getByRole("link", { name: "Portfolio" }).first().click();
  await expect(heading(page, "Portfolio, Mar 2026")).toBeVisible();
  await expect(page).toHaveTitle("Market Operations Console");

  await page.goBack();
  await expect(heading(page, "Germany, Mar 2026")).toBeVisible();
  await expect(page).toHaveTitle(
    "Germany, Mar 2026 · Market Operations Console",
  );
});
