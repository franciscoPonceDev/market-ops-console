import { expect, test, type Page } from "@playwright/test";

const composer = (page: Page) =>
  page.getByRole("textbox", { name: "Ask about the portfolio" });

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
      await page.goto("/");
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
  await page.goto("/");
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
