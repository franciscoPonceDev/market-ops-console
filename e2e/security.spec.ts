import { expect, test, type Page } from "@playwright/test";
import { openDashboard } from "./helpers";

for (const path of ["/", "/no-such-page", "/api/live?tick=1"]) {
  test(`${path} is sent with the security headers`, async ({ request }) => {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"]).toContain("script-src 'self';");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}

// Read from what the server sends, not from the build: part of a page can be added per request.
for (const path of ["/", "/?mode=analyst", "/no-such-page"]) {
  test(`${path} has no script written into the page`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)];
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.filter(([, rest]) => !rest?.includes("src="))).toEqual([]);
  });
}

/** Everything the policy blocks from now on, on any page this tab opens, and every console error. */
async function watch(page: Page) {
  const problems: string[] = [];
  await page.exposeFunction("onBlocked", (text: string) => {
    problems.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const tell = Reflect.get(window, "onBlocked") as (text: string) => void;
      tell(
        `${event.effectiveDirective} blocked ${event.blockedURI} at ${event.sourceFile}:${event.lineNumber} ${event.sample}`,
      );
    });
  });
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

test("the policy blocks nothing the console does", async ({ page }) => {
  const problems = await watch(page);

  await openDashboard(page);
  await expect(page.locator(".recharts-wrapper")).toHaveCount(2);
  await expect(page.getByText("Loading map…")).toHaveCount(0);

  await page.getByRole("radio", { name: "Analyst" }).check();
  await expect(
    page.getByRole("table", { name: "Figures by month" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Go live" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.waitForResponse((response) =>
    response.url().includes("/api/live"),
  );

  await page.getByRole("button", { name: "Edit rules" }).click();
  await page.getByRole("button", { name: "Add rule" }).click();
  await page.getByLabel("Threshold (%)").fill("200");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect(page.getByText("Alert rules saved.")).toBeVisible();

  // Opening the palette locks scrolling with a style element.
  await page.keyboard.press("Control+k");
  await expect(
    page.getByRole("dialog", { name: "Command palette" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page
    .getByRole("textbox", { name: "Ask about the portfolio" })
    .fill("Which markets are at risk?");
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("High confidence", { exact: true }),
  ).toBeVisible();

  expect(problems).toEqual([]);
});

test("a late script from React is not reported as an error", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("request", (request) => {
    if (request.url().includes("/api/errors")) problems.push("reported");
  });
  // React's own small runtime is the one that reads the `data-rxi` marks in the page. Its name is hashed.
  let delayed = 0;
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes("dataset.rxi")) {
      delayed += 1;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    await route.fulfill({ response, body });
  });
  // Without the error itself this test would prove nothing.
  await page.addInitScript(() => {
    const handoffs: boolean[] = [];
    Object.assign(window, { handoffs });
    window.addEventListener("error", (event) => {
      if (/React error #419|this Suspense boundary/.test(event.message))
        // After the app's own listener.
        setTimeout(() => handoffs.push(event.defaultPrevented));
    });
  });
  await openDashboard(page);
  await expect.poll(() => delayed).toBe(1);
  await page.waitForTimeout(500);
  const handoffs = await page.evaluate(
    () => Reflect.get(window, "handoffs") as boolean[],
  );
  expect(handoffs).toContain(true);
  expect(handoffs).not.toContain(false);
  expect(problems).toEqual([]);
});
