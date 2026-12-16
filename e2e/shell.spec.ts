import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDashboard } from "./helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const CANVAS = { light: "rgb(238, 241, 242)", dark: "rgb(16, 25, 29)" };

async function activeId(page: Page): Promise<string> {
  return page.evaluate(() => document.activeElement?.id ?? "");
}

async function resizeHandle(page: Page) {
  const handle = page.getByRole("separator", { name: "Resize assistant" });
  const box = await handle.boundingBox();
  if (!box) throw new Error("handle has no box");
  return { handle, box };
}

test.describe("skip links", () => {
  test("show on top of the header when focused", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openDashboard(page);
    for (const name of ["Skip to main content", "Skip to assistant"]) {
      await page.keyboard.press("Tab");
      const link = page.getByRole("link", { name });
      await expect(link).toBeFocused();
      const onTop = await link.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, y + height / 2) === el;
      });
      expect(onTop).toBe(true);
    }
  });

  test("the first two Tab stops are the skip links and each moves focus to its target", async ({
    page,
  }) => {
    await openDashboard(page);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to main content" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await activeId(page)).toBe("main");

    await openDashboard(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to assistant" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await activeId(page)).toBe("assistant");
  });

  test("the assistant skip link works while the panel is collapsed", async ({
    page,
  }) => {
    await openDashboard(page);
    await page.getByRole("button", { name: "Collapse assistant" }).click();
    const body = page.locator("#assistant-body");
    await expect(body).toHaveCount(1);
    await expect(body).toBeHidden();

    const skip = page.getByRole("link", { name: "Skip to assistant" });
    await skip.focus();
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await activeId(page)).toBe("assistant");
    await expect(body).toHaveCount(1);
    await expect(body).toBeHidden();
  });
});

test("has exactly one header, breadcrumb nav, main and Assistant aside", async ({
  page,
}) => {
  await openDashboard(page);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("navigation")).toHaveCount(1);
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("complementary")).toHaveCount(1);
  await expect(
    page.getByRole("complementary", { name: "Assistant" }),
  ).toHaveCount(1);
});

test.describe("resizing", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("dragging the handle and the arrow keys resize the panel", async ({
    page,
  }) => {
    await openDashboard(page);
    const { handle, box } = await resizeHandle(page);
    const aside = page.getByRole("complementary", { name: "Assistant" });
    const widthOf = async () => (await aside.boundingBox())?.width ?? 0;

    expect(await widthOf()).toBeCloseTo(360, 0);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // The panel ends at the viewport edge, so its width is the distance from the pointer to it.
    const dragged = 1280 - (x - 100);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 100, y, { steps: 5 });
    await page.mouse.up();
    expect(await widthOf()).toBeCloseTo(dragged, 0);
    await expect(handle).toHaveAttribute(
      "aria-valuenow",
      String(Math.round(dragged)),
    );

    await handle.focus();
    await page.keyboard.press("ArrowLeft");
    expect(await widthOf()).toBeCloseTo(dragged + 16, 0);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    expect(await widthOf()).toBeCloseTo(dragged - 16, 0);
    await page.keyboard.press("Home");
    expect(await widthOf()).toBeCloseTo(280, 0);
  });

  test("the panel edge does not jump when the handle is grabbed off-centre", async ({
    page,
  }) => {
    await openDashboard(page);
    const { handle, box } = await resizeHandle(page);
    const x = box.x + 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 1, y);
    await page.mouse.up();
    await expect(handle).toHaveAttribute("aria-valuenow", "361");
    await page.mouse.move(x - 50, y);
    await expect(handle).toHaveAttribute("aria-valuenow", "361");
  });

  for (const button of ["right", "middle"] as const) {
    test(`the ${button} mouse button does not drag the handle`, async ({
      page,
    }) => {
      await openDashboard(page);
      const { handle, box } = await resizeHandle(page);
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down({ button });
      await page.mouse.move(x - 100, y, { steps: 5 });
      await page.mouse.up({ button });
      await expect(handle).toHaveAttribute("aria-valuenow", "360");
    });
  }
});

for (const scheme of ["light", "dark"] as const) {
  for (const [label, viewport] of [
    ["desktop", { width: 1280, height: 800 }],
    ["320px", { width: 320, height: 800 }],
  ] as const) {
    test(`no WCAG 2.2 AA axe violations: ${scheme}, ${label}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: scheme });
      await openDashboard(page);
      const results = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test.describe("at 320px", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test("there is no sideways scroll and the resize handle is not visible", async ({
    page,
  }) => {
    await openDashboard(page);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(
      page.getByRole("separator", { name: "Resize assistant" }),
    ).toBeHidden();
  });
});

test("reduced motion makes transitions instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openDashboard(page);
  const duration = await page
    .getByRole("button", { name: "Collapse assistant" })
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(duration).toBe("0s");
});

test("table figures render at equal digit widths", async ({ page }) => {
  await openDashboard(page);
  const cell = page
    .getByRole("table", { name: "Europe" })
    .getByRole("cell")
    .nth(1);
  const widthOf = (text: string) =>
    cell.evaluate((el, value) => {
      const span = document.createElement("span");
      span.textContent = value;
      el.replaceChildren(span);
      return span.getBoundingClientRect().width;
    }, text);
  const narrow = await widthOf("1111");
  const wide = await widthOf("8888");
  expect(narrow).toBeGreaterThan(0);
  expect(narrow).toBeCloseTo(wide, 1);
});

test.describe("page background", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`follows the OS setting: ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openDashboard(page);
      const bg = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(bg).toBe(CANVAS[scheme]);
    });

    test(`data-theme on html overrides the OS setting: ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({
        colorScheme: scheme === "light" ? "dark" : "light",
      });
      await openDashboard(page);
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("data-theme", theme),
        scheme,
      );
      const bg = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(bg).toBe(CANVAS[scheme]);
    });
  }
});

test.describe("region tables fit inside their cards", () => {
  async function expectTablesFit(page: Page) {
    const overflows = await page.getByRole("table").evaluateAll((tables) =>
      tables.map((table) => {
        const card = table.parentElement;
        if (!card) throw new Error("table has no card");
        return (
          table.getBoundingClientRect().right -
          card.getBoundingClientRect().right
        );
      }),
    );
    expect(overflows).toHaveLength(4);
    for (const overflow of overflows) expect(overflow).toBeLessThanOrEqual(0);

    // Fixed column widths can hide text spilling into the next cell.
    const spilling = await page.locator("th, td").evaluateAll((cells) =>
      cells
        .filter((cell) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          const text = range.getBoundingClientRect();
          const style = getComputedStyle(cell);
          const box = cell.getBoundingClientRect();
          return (
            text.left < box.left + parseFloat(style.paddingLeft) - 1 ||
            text.right > box.right - parseFloat(style.paddingRight) + 1
          );
        })
        .map((cell) => cell.textContent),
    );
    expect(spilling).toEqual([]);
  }

  for (const width of [320, 640, 768, 820, 864, 1024, 1180, 1280]) {
    test(`at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDashboard(page);
      await expectTablesFit(page);
    });
  }

  test("at 1280px with the assistant at its widest", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openDashboard(page);
    await page.getByRole("separator", { name: "Resize assistant" }).focus();
    await page.keyboard.press("End");
    await expectTablesFit(page);
  });
});
