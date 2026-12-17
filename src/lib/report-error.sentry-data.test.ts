import "@sentry/browser";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";
import { server } from "@/mocks/server";

// The real Sentry package, with only its server faked, so this sees what would really be sent.
// It is imported above, so the waits below don't include loading it.
const WAIT = { timeout: 5000 };
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("sends Sentry the error, and nothing about what was clicked, the query or the visitor", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv(
    "NEXT_PUBLIC_SENTRY_DSN",
    "https://key@example.ingest.sentry.io/1",
  );
  const sent: string[] = [];
  server.use(
    http.post("https://example.ingest.sentry.io/*", async ({ request }) => {
      sent.push(await request.text());
      return HttpResponse.json({});
    }),
  );
  const { reportError } = await import("./report-error");

  // The first error loads Sentry, which then starts watching the page.
  reportError("Card failed", new Error("first"));
  await vi.waitFor(() => expect(sent.join()).toContain("first"), WAIT);

  const button = document.createElement("button");
  button.setAttribute("aria-label", "Delete chat: my secret question");
  document.body.append(button);
  button.click();
  window.history.replaceState(null, "", "/?market=secret-market");
  reportError("Card failed", new Error("second"));
  await vi.waitFor(() => expect(sent.join()).toContain("second"), WAIT);
  button.remove();

  const everything = sent.join("\n");
  expect(everything).not.toContain("secret question");
  expect(everything).not.toContain("secret-market");
  expect(everything).not.toContain('"infer_ip":"auto"');
  expect(everything).not.toContain('"type":"session"');
});
