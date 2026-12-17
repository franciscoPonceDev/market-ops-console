import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  AXE_TAGS,
  dashboardHeading,
  expectNothingSpills,
  openDashboard,
  drawEverything,
} from "./helpers";

const mapCard = (page: Page) =>
  page.getByRole("heading", { level: 3, name: "Markets map" });

/** The market chips, whichever panel they are on. */
const chips = (page: Page) => page.locator("ul[aria-label] a[data-market]");

/** Clicks a point that is on the shape and not under a chip, as a person would. */
async function clickShape(page: Page, panel: number, id: string) {
  const svg = page.locator("svg[data-panel]").nth(panel);
  // elementFromPoint only sees what is on screen.
  await svg.scrollIntoViewIfNeeded();
  const point = await svg.evaluate((svg, marketId) => {
    if (!(svg instanceof SVGSVGElement)) return null;
    const path = svg.querySelector<SVGGeometryElement>(
      `path[data-market='${marketId}']`,
    );
    const ctm = svg.getScreenCTM();
    if (!path || !ctm) return null;
    const box = path.getBBox();
    for (let row = 1; row < 40; row++) {
      for (let col = 1; col < 40; col++) {
        const spot = new DOMPoint(
          box.x + (box.width * col) / 40,
          box.y + (box.height * row) / 40,
        );
        if (!path.isPointInFill(spot)) continue;
        const screen = spot.matrixTransform(ctm);
        if (document.elementFromPoint(screen.x, screen.y) === path) {
          return { x: screen.x, y: screen.y };
        }
      }
    }
    return null;
  }, id);
  if (!point) throw new Error(`no clickable point on ${id}`);
  await page.mouse.click(point.x, point.y);
}

test("keyboard only: reach Germany on the map, open it, and Back brings the map back", async ({
  page,
}) => {
  await openDashboard(page);
  const germany = page.getByRole("link", { name: /^Germany: revenue/ });
  await expect(germany).toBeVisible();
  const first = page.locator("a[data-market][tabindex='0']");
  for (let presses = 0; presses < 60; presses++) {
    if (await first.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(first).toBeFocused();
  for (let presses = 0; presses < 13; presses++) {
    if (await germany.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("ArrowRight");
  }
  await expect(germany).toBeFocused();
  await expect(page.getByTestId("map-caption")).toContainText("Germany");
  await page.keyboard.press("Enter");

  const view = page.getByRole("heading", {
    level: 2,
    name: "Germany, May 2026",
  });
  await expect(view).toBeFocused();
  await expect(mapCard(page)).toHaveCount(0);

  await page.goBack();
  await expect(dashboardHeading(page)).toHaveText("Portfolio, May 2026");
  await expect(mapCard(page)).toBeVisible();
  await drawEverything(page);
  await expect(germany).toBeVisible();
});

test("clicking a country's shape opens it, on the world and in Europe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openDashboard(page);
  await expect(page.locator("svg[data-panel]")).toHaveCount(2);
  await clickShape(page, 0, "jp");
  await expect(page).toHaveURL(/market=jp/);
  await page.goBack();
  await expect(mapCard(page)).toBeVisible();
  // Germany's shape on the world panel, where it has no chip.
  await clickShape(page, 0, "de");
  await expect(page).toHaveURL(/market=de/);
});

test("the colour choice comes from the URL and survives a drill and Back", async ({
  page,
}) => {
  await openDashboard(page, "/?kpi=yoy");
  // The radar offers the same KPIs under another legend.
  const colourBy = page.getByRole("group", { name: "Colour by" });
  const yoy = colourBy.getByRole("radio", { name: "YoY" });
  await expect(yoy).toBeChecked();
  await expect(page.getByRole("list", { name: "Colour key" })).toContainText(
    "Below −10%",
  );
  await page.getByRole("link", { name: /^Germany: year on year/ }).click();
  await expect(page).toHaveURL(/kpi=yoy/);
  await page.goBack();
  await expect(yoy).toBeChecked();
  await colourBy.getByRole("radio", { name: "Vs forecast" }).check();
  await expect(page).toHaveURL(/kpi=attainment/);
});

for (const scheme of ["light", "dark"] as const) {
  for (const width of [320, 1280]) {
    test(`the map with its table open is axe clean and fits, ${scheme} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await openDashboard(page);
      await expect(chips(page).first()).toBeVisible();
      await page.getByRole("button", { name: "View map as table" }).click();
      await expect(
        page.getByRole("table", { name: "Revenue by market, May 2026" }),
      ).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
      if (width === 320) await expectNothingSpills(page);
    });
  }
}

for (const url of [
  "/",
  "/?region=na",
  "/?region=eu",
  "/?region=apac",
  "/?region=latam",
]) {
  test(`no two chips overlap at 1280px, ${url}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openDashboard(page, url);
    await expect(chips(page).first()).toBeVisible();
    const boxes = await chips(page).evaluateAll((links) =>
      links.map((link) => {
        const { left, top, right, bottom } = link.getBoundingClientRect();
        return {
          id: link.getAttribute("data-market"),
          left,
          top,
          right,
          bottom,
        };
      }),
    );
    const overlaps = boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .flatMap((b) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom
            ? [`${a.id} and ${b.id}`]
            : [],
        ),
    );
    expect(overlaps).toEqual([]);
  });
}

test("no two chips overlap at the widths in between", async ({ page }) => {
  const found: string[] = [];
  for (const url of [
    "/",
    "/?region=na",
    "/?region=eu",
    "/?region=apac",
    "/?region=latam",
  ]) {
    await openDashboard(page, url);
    await expect(chips(page).first()).toBeVisible();
    for (const width of [
      320, 360, 412, 480, 540, 600, 680, 768, 900, 1024, 1100, 1200, 1440, 1680,
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const overlaps = await chips(page).evaluateAll((links) => {
        const boxes = links.map((link) => ({
          id: link.getAttribute("data-market"),
          box: link.getBoundingClientRect(),
        }));
        return boxes.flatMap((a, i) =>
          boxes
            .slice(i + 1)
            .filter(
              (b) =>
                a.box.left < b.box.right &&
                b.box.left < a.box.right &&
                a.box.top < b.box.bottom &&
                b.box.top < a.box.bottom,
            )
            .map((b) => `${a.id} and ${b.id}`),
        );
      });
      found.push(...overlaps.map((pair) => `${url} at ${width}: ${pair}`));
    }
  }
  expect(found).toEqual([]);
});

test("Europe's chips show their figures beside the world", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openDashboard(page);
  const germany = page.getByRole("link", { name: /^Germany: revenue/ });
  await expect(germany.getByText("$1.68M")).toBeVisible();
});

test("the labels scroll under the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openDashboard(page);
  await expect(chips(page).first()).toBeVisible();
  const onTop = await chips(page)
    .first()
    .evaluate((chip) => {
      window.scrollBy(0, chip.getBoundingClientRect().top - 10);
      const { left, top, width, height } = chip.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return { top, inHeader: hit?.closest("header") != null };
    });
  expect(onTop.top).toBeLessThan(30);
  expect(onTop.inHeader).toBe(true);
});

for (const scheme of ["light", "dark"] as const) {
  test(`the focus ring sits on the label's own background, ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openDashboard(page);
    const us = page.locator("li a[data-market='us']");
    await us.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await expect(us).toBeFocused();
    const ring = await us.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        width: parseFloat(style.outlineWidth),
        offset: parseFloat(style.outlineOffset),
      };
    });
    expect(ring.width).toBe(2);
    expect(ring.offset).toBeLessThanOrEqual(-ring.width);
  });
}

test("the colour key keeps its colours in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openDashboard(page);
  const colours = await page
    .getByRole("list", { name: "Colour key" })
    .locator("[data-step]")
    .evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    );
  expect(new Set(colours).size).toBe(5);
});

test("the shapes and the atlas load after the page, not with it", async ({
  page,
}) => {
  // Only the atlas has country names such as this.
  const MARKER = "Tanzania";
  const html = await (await page.request.get("/")).text();
  const initial = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(
    (match) => match[1] ?? "",
  );
  expect(initial.length).toBeGreaterThan(0);
  for (const src of initial) {
    const body = await (await page.request.get(src)).text();
    expect(body, src).not.toContain(MARKER);
  }

  const later: string[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) later.push(response.url());
  });
  await openDashboard(page);
  await expect(chips(page).first()).toBeVisible();
  const withAtlas: string[] = [];
  for (const url of new Set(later)) {
    if ((await (await page.request.get(url)).text()).includes(MARKER)) {
      withAtlas.push(url);
    }
  }
  expect(withAtlas.length).toBeGreaterThan(0);
  for (const url of withAtlas) {
    expect(initial.some((src) => url.endsWith(src))).toBe(false);
  }
});
