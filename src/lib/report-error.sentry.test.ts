import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./send-beacon", () => ({ sendBeacon: vi.fn() }));

const init = vi.fn();
const captureException = vi.fn();
const loaded = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.doMock("@sentry/browser", () => {
    loaded();
    return { init, captureException };
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.doUnmock("@sentry/browser");
  init.mockClear();
  captureException.mockClear();
  loaded.mockClear();
});

async function report(error: Error) {
  const { reportError } = await import("./report-error");
  reportError("Card failed", error);
}

/** For proving something never happens: gives the dynamic import and its init time to finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("reportError with Sentry", () => {
  it("never imports Sentry without a DSN", async () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");
    await report(new Error("boom"));
    await settle();
    expect(loaded).not.toHaveBeenCalled();
  });

  it("hands the error to Sentry when there is a DSN", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SENTRY_DSN",
      "https://key@example.ingest.sentry.io/1",
    );
    const error = new Error("boom");
    await report(error);
    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(error, expect.anything()),
    );
    expect(init).toHaveBeenCalledOnce();
  });

  it("turns off Sentry's own global handlers, so nothing is sent twice", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SENTRY_DSN",
      "https://key@example.ingest.sentry.io/1",
    );
    await report(new Error("boom"));
    await vi.waitFor(() => expect(init).toHaveBeenCalled());
    const options = init.mock.calls[0]?.[0] as {
      integrations: (defaults: { name: string }[]) => { name: string }[];
    };
    const kept = options.integrations([
      { name: "GlobalHandlers" },
      { name: "Dedupe" },
    ]);
    expect(kept.map((integration) => integration.name)).toEqual(["Dedupe"]);
  });

  it("does not throw when Sentry fails to load", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SENTRY_DSN",
      "https://key@example.ingest.sentry.io/1",
    );
    vi.doMock("@sentry/browser", () => {
      throw new Error("chunk failed");
    });
    await expect(report(new Error("boom"))).resolves.toBeUndefined();
    await settle();
  });

  it("tags the error with what failed", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SENTRY_DSN",
      "https://key@example.ingest.sentry.io/1",
    );
    await report(new Error("boom"));
    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(expect.anything(), {
        tags: { what: "Card failed" },
      }),
    );
  });

  it("tries again for the next error, after a start that failed", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SENTRY_DSN",
      "https://key@example.ingest.sentry.io/1",
    );
    // A failed start is handled like a failed download, and can be made to fail just once.
    init.mockImplementationOnce(() => {
      throw new Error("offline");
    });
    await report(new Error("first"));
    await settle();
    expect(captureException).not.toHaveBeenCalled();
    const second = new Error("second");
    await report(second);
    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(second, expect.anything()),
    );
  });
});
