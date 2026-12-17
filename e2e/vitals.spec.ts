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
  const accepted = page.waitForResponse((response) =>
    response.url().endsWith("/api/vitals"),
  );

  // The query must stay out of what is sent.
  await openDashboard(page, "/?mode=analyst");
  // CLS, LCP and INP are only final once the page is hidden.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  expect((await accepted).status()).toBe(204);
  const vitals = () =>
    page.evaluate(() =>
      (Reflect.get(window, "sentBeacons") as string[]).filter((entry) =>
        entry.startsWith("/api/vitals "),
      ),
    );
  await expect.poll(async () => (await vitals()).length).toBeGreaterThan(0);
  for (const entry of await vitals()) {
    const metric = JSON.parse(entry.slice("/api/vitals ".length)) as {
      path: string;
    };
    expect(metric.path).toBe("/");
  }
});
