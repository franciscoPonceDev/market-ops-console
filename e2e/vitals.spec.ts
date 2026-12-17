import { expect, test } from "@playwright/test";
import { openDashboard } from "./helpers";

test("a visit sends web vitals, which the server accepts", async ({ page }) => {
  // Playwright can't see a beacon's body, so the page writes down what it sends.
  await page.addInitScript(() => {
    const sent: string[] = [];
    Object.assign(window, { sentBeacons: sent });
    const original = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => {
      if (data instanceof Blob)
        void data.text().then((text) => sent.push(`${url} ${text}`));
      return original(url, data);
    };
  });
  const answers: number[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith("/api/vitals")) answers.push(response.status());
  });

  // The query must stay out of what is sent.
  await openDashboard(page, "/?mode=analyst");
  // LCP is final at the first real key press, which a script can't fake.
  await page.keyboard.press("Shift");
  // CLS and INP are only final once the page is hidden.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  const vitals = async () => {
    const sent = await page.evaluate(
      () => Reflect.get(window, "sentBeacons") as string[],
    );
    return sent
      .filter((entry) => entry.startsWith("/api/vitals "))
      .map(
        (entry) =>
          JSON.parse(entry.slice("/api/vitals ".length)) as {
            name: string;
            path: string;
          },
      );
  };
  await expect
    .poll(async () => (await vitals()).map(({ name }) => name))
    .toEqual(expect.arrayContaining(["CLS", "FCP", "LCP", "TTFB"]));
  const sent = await vitals();
  await expect.poll(() => answers.length).toBeGreaterThanOrEqual(sent.length);
  expect(new Set(answers)).toEqual(new Set([204]));
  expect(new Set(sent.map(({ path }) => path))).toEqual(new Set(["/"]));
});
