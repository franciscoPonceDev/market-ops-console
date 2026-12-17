import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

// The module listens as soon as it loads, so each test loads a copy and removes its listeners after.
let added: [string, EventListenerOrEventListenerObject][] = [];
beforeEach(async () => {
  vi.mocked(reportError).mockClear();
  vi.resetModules();
  const real = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation(
    (type: string, listener: EventListenerOrEventListenerObject) => {
      added.push([type, listener]);
      real(type, listener);
    },
  );
  await import("./instrumentation-client");
});
afterEach(() => {
  for (const [type, listener] of added)
    window.removeEventListener(type, listener);
  added = [];
  vi.restoreAllMocks();
});

/** jsdom has no PromiseRejectionEvent, so this has the same shape. */
function rejection(reason: unknown) {
  return Object.assign(new Event("unhandledrejection"), { reason });
}

describe("instrumentation-client", () => {
  it("reports an uncaught error", () => {
    const error = new Error("boom");
    window.dispatchEvent(new ErrorEvent("error", { error, message: "boom" }));
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Uncaught error",
      error,
    );
  });

  it("reports an unhandled rejection", () => {
    const reason = new Error("no catch");
    window.dispatchEvent(rejection(reason));
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Unhandled rejection",
      reason,
    );
  });

  it.each([
    "Minified React error #419; visit https://react.dev/errors/419 for the full message",
    "The server could not finish this Suspense boundary, likely due to an error during server rendering.",
  ])(
    "ignores React handing a part of the page to the browser, and keeps it out of the console: %s",
    (message) => {
      const event = new ErrorEvent("error", {
        error: new Error(message),
        cancelable: true,
      });
      window.dispatchEvent(event);
      expect(reportError).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(true);
    },
  );

  it("still reports that handoff when the server failed, which gives it a digest", () => {
    const error = Object.assign(new Error("Minified React error #419;"), {
      digest: "1234567",
    });
    window.dispatchEvent(new ErrorEvent("error", { error, cancelable: true }));
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Uncaught error",
      error,
    );
  });

  it("ignores an event with no error object, like the browser's ResizeObserver notice", () => {
    window.dispatchEvent(
      new ErrorEvent("error", {
        message:
          "ResizeObserver loop completed with undelivered notifications.",
      }),
    );
    expect(reportError).not.toHaveBeenCalled();
  });

  it("ignores a rejection with no reason", () => {
    window.dispatchEvent(rejection(undefined));
    expect(reportError).not.toHaveBeenCalled();
  });
});
