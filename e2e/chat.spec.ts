import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { AXE_TAGS, openDashboard } from "./helpers";

const composer = (page: Page) =>
  page.getByRole("textbox", { name: "Ask about the portfolio" });

async function ask(page: Page, question: string) {
  await composer(page).fill(question);
  await composer(page).press("Enter");
}

const conversation = (page: Page) =>
  page.getByRole("region", { name: "Conversation" });
const sources = (page: Page) =>
  page.getByRole("list", { name: "From the dataset" }).getByRole("listitem");

/** An at-risk answer on screen, finished, with its four sources. */
async function finishedAnswer(page: Page) {
  await ask(page, "Which markets are at risk?");
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();
  await expect(sources(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
}

async function scrollPageToBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForFunction(
    () =>
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 1,
  );
}

test.describe("composer position", () => {
  for (const [width, height] of [
    [1280, 800],
    [1024, 768],
  ] as const) {
    test(`is fully in view at ${width}x${height}, on load and at the page bottom`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openDashboard(page);
      const send = page.getByRole("button", { name: "Send" });
      await expect(composer(page)).toBeInViewport({ ratio: 1 });
      await expect(send).toBeInViewport({ ratio: 1 });

      await scrollPageToBottom(page);
      await expect(composer(page)).toBeInViewport({ ratio: 1 });
      await expect(send).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
    });
  }
});

test("the sticky header fits on one row at 1024px and stays on top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openDashboard(page);
  const header = page.getByRole("banner");
  const clipped = await header.evaluate(
    (el) => el.scrollHeight > el.clientHeight,
  );
  expect(clipped).toBe(false);
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  const search = await page
    .getByRole("button", { name: "Search markets" })
    .boundingBox();
  if (!title || !search) throw new Error("no boxes");
  expect(
    Math.abs(title.y + title.height / 2 - (search.y + search.height / 2)),
  ).toBeLessThan(4);

  await scrollPageToBottom(page);
  expect((await header.boundingBox())?.y).toBe(0);
});

test("asking streams an answer, and a citation updates the URL without losing the chat", async ({
  page,
}) => {
  await openDashboard(page);
  await ask(page, "Which markets are at risk?");

  const surface = page.getByText("AI-generated").locator("..");
  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();
  await expect(surface).toContainText("Three markets");
  await expect(page.getByText("High confidence", { exact: true })).toHaveCount(
    0,
  );

  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();
  await expect(sources(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();

  await page.evaluate(() => Object.assign(window, { stillHere: true }));
  await page.getByRole("link", { name: /Germany · Mar 2026/ }).click();
  await expect(page).toHaveURL(/\?market=de&period=2026-03$/);
  await expect(
    page.getByRole("heading", { level: 2, name: "Germany, Mar 2026" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Products in Germany" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Which markets are at risk?" }),
  ).toBeVisible();
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { level: 3, name: "Which markets are at risk?" }),
  ).toBeVisible();
  expect(await page.evaluate(() => "stillHere" in window)).toBe(true);
});

test("Stop keeps the partial answer, marks it, and nothing more arrives", async ({
  page,
}) => {
  await openDashboard(page);
  await ask(page, "Give me a full summary");
  const surface = page.getByText("AI-generated").locator("..");
  await expect(surface).toContainText("Here's the portfolio");
  await page.getByRole("button", { name: "Stop" }).click();

  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
  await expect(page.getByText("High confidence", { exact: true })).toHaveCount(
    0,
  );
  const kept = await surface.innerText();
  expect(kept).toContain("Here's the portfolio");

  // The rest of the answer would take about three seconds to stream.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const tick = () =>
          ++frames < 60 ? requestAnimationFrame(tick) : resolve();
        requestAnimationFrame(tick);
      }),
  );
  expect(await surface.innerText()).toBe(kept);
});

test("Stop doesn't send the question being drafted", async ({ page }) => {
  await openDashboard(page);
  await ask(page, "Give me a full summary");
  await composer(page).fill("Second?");
  await page.getByRole("button", { name: "Stop" }).click();

  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  await expect(composer(page)).toHaveValue("Second?");
  await expect(
    conversation(page).getByRole("heading", { level: 3 }),
  ).toHaveCount(1);
});

test("double-clicking Send asks once and doesn't stop the answer", async ({
  page,
}) => {
  await openDashboard(page);
  await composer(page).fill("Give me a full summary");
  await page.getByRole("button", { name: "Send" }).dblclick();

  await expect(page.getByText("AI-generated")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();
});

test("double-clicking Stop doesn't send the question being drafted", async ({
  page,
}) => {
  await openDashboard(page);
  await ask(page, "Give me a full summary");
  await composer(page).fill("Second?");
  await page.getByRole("button", { name: "Stop" }).dblclick();

  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  await expect(composer(page)).toHaveValue("Second?");
});

test.describe("following the stream", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  // The summary takes several seconds to stream, twice.
  test.setTimeout(60_000);
  const SLOW = { timeout: 20_000 };

  const gapToBottom = (page: Page) =>
    conversation(page).evaluate(
      (el) => el.scrollHeight - el.scrollTop - el.clientHeight,
    );

  const scrollTop = (page: Page) =>
    conversation(page).evaluate((el) => el.scrollTop);

  test("lets go after one small scroll up", async ({ page }) => {
    await openDashboard(page);
    await ask(page, "Give me a full summary");
    await expect.poll(() => scrollTop(page), SLOW).toBeGreaterThan(60);

    await conversation(page).hover();
    await page.mouse.wheel(0, -20);
    await expect.poll(() => gapToBottom(page), SLOW).toBeGreaterThan(60);
  });

  test("shows the end of the answer after the panel was closed meanwhile", async ({
    page,
  }) => {
    await openDashboard(page);
    await ask(page, "Give me a full summary");
    await expect.poll(() => scrollTop(page), SLOW).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Collapse assistant" }).click();
    await expect(page.getByText(/^\w+ confidence$/)).toBeAttached(SLOW);

    await page.getByRole("button", { name: "Expand assistant" }).click();
    await expect.poll(() => gapToBottom(page)).toBeLessThanOrEqual(2);
  });

  test("follows again after Retry", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 });
    await openDashboard(page);
    await ask(page, "Will sales grow next year?");
    await expect(
      page.getByRole("heading", { name: "Can't answer from this data" }),
    ).toBeVisible();
    await ask(page, "Force error (demo)");
    const retry = page.getByRole("button", { name: "Retry" });
    await expect(retry).toBeAttached();
    await conversation(page).evaluate((el) => {
      el.scrollTop = 0;
    });
    // Reaches Retry without scrolling to it, unlike a real click.
    await retry.dispatchEvent("click");
    await expect.poll(() => gapToBottom(page)).toBeLessThanOrEqual(2);
    expect(await scrollTop(page)).toBeGreaterThan(0);
  });

  test("follows at the bottom, lets go when the reader scrolls up, follows again on asking", async ({
    page,
  }) => {
    await openDashboard(page);
    await ask(page, "Give me a full summary");

    await expect.poll(async () => (await scrollTop(page)) > 0, SLOW).toBe(true);
    await expect.poll(() => gapToBottom(page), SLOW).toBeLessThanOrEqual(2);

    const before = await conversation(page).evaluate((el) => {
      el.scrollTop = 0;
      return el.scrollHeight;
    });
    await expect
      .poll(() => conversation(page).evaluate((el) => el.scrollHeight), SLOW)
      .toBeGreaterThan(before);
    expect(await scrollTop(page)).toBe(0);

    await expect(page.getByRole("button", { name: "Send" })).toBeVisible(SLOW);
    expect(await scrollTop(page)).toBe(0);

    await ask(page, "Give me a full summary");
    await expect.poll(async () => (await scrollTop(page)) > 0, SLOW).toBe(true);
    await expect.poll(() => gapToBottom(page), SLOW).toBeLessThanOrEqual(2);
  });
});

test.describe("narrow layouts with an answer on screen", () => {
  async function expectTextInsideCards(page: Page) {
    const spilling = await page
      .getByRole("list", { name: "From the dataset" })
      .getByRole("link")
      .evaluateAll((cards) =>
        cards.flatMap((card) => {
          const box = card.getBoundingClientRect();
          return [...card.children]
            .filter((child) => {
              const range = document.createRange();
              range.selectNodeContents(child);
              const text = range.getBoundingClientRect();
              return text.left < box.left - 1 || text.right > box.right + 1;
            })
            .map((child) => child.textContent);
        }),
      );
    expect(spilling).toEqual([]);
  }

  test("at 320px: no sideways scroll, no overflowing text, equal side gaps", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openDashboard(page);
    await finishedAnswer(page);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expectTextInsideCards(page);

    const cards = [
      page.getByText("AI-generated").locator(".."),
      ...(await sources(page).getByRole("link").all()),
    ];
    const width = await page.evaluate(
      () => document.documentElement.clientWidth,
    );
    for (const card of cards) {
      const box = await card.boundingBox();
      if (!box) throw new Error("card has no box");
      expect(box.x).toBeGreaterThan(0);
      expect(Math.abs(box.x - (width - box.x - box.width))).toBeLessThanOrEqual(
        1,
      );
    }
  });

  test("in a 280px-wide panel no citation text overflows its card", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openDashboard(page);
    await page.getByRole("separator", { name: "Resize assistant" }).focus();
    await page.keyboard.press("Home");
    await finishedAnswer(page);
    const panel = await page
      .getByRole("complementary", { name: "Assistant" })
      .boundingBox();
    expect(panel?.width).toBeCloseTo(280, 0);
    await expectTextInsideCards(page);
  });
});

test.describe("axe with answers on screen", () => {
  async function expectNoViolations(page: Page) {
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  }

  for (const scheme of ["light", "dark"] as const) {
    for (const [label, viewport] of [
      ["desktop", { width: 1280, height: 800 }],
      ["320px", { width: 320, height: 800 }],
    ] as const) {
      test(`a finished answer with citations: ${scheme}, ${label}`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme: scheme });
        await openDashboard(page);
        await finishedAnswer(page);
        await expectNoViolations(page);
      });
    }
  }

  test("an abstain answer", async ({ page }) => {
    await openDashboard(page);
    await ask(page, "Will sales grow next year?");
    await expect(
      page.getByRole("heading", { name: "Can't answer from this data" }),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("an error", async ({ page }) => {
    await openDashboard(page);
    await ask(page, "Force error (demo)");
    await expect(
      page.getByRole("heading", { name: "Couldn't get an answer" }),
    ).toBeVisible();
    await expectNoViolations(page);
  });
});

test("the assistant says what it's answering about, and reads 'here' from the view", async ({
  page,
}) => {
  await openDashboard(page);
  await expect(page.getByText("Answering about: Portfolio · ")).toBeVisible();

  await openDashboard(page, "/?market=de");
  await expect(
    page.getByText("Answering about: Germany · May 2026"),
  ).toBeVisible();
  await expect(composer(page)).toHaveAccessibleDescription(
    "Answering about: Germany · May 2026",
  );

  await ask(page, "Why is it down here?");
  await expect(conversation(page)).toContainText(
    "Germany's revenue fell in early 2026",
  );
  const scan = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(scan.violations).toEqual([]);
});
