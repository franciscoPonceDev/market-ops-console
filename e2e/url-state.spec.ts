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
  const link = page.getByRole("main").getByRole("link", { name, exact: true });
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
