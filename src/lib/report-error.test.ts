import { errorReportSchema } from "@/lib/schemas/telemetry";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendBeacon = vi.fn();
vi.mock("./send-beacon", () => ({ sendBeacon }));

/** A fresh copy, so what was already reported doesn't carry over. */
async function load() {
  vi.resetModules();
  return (await import("./report-error")).reportError;
}

type Sent = {
  what: string;
  name: string;
  message: string;
  stack: string;
  digest?: string;
  path: string;
};
const lastSent = () => sendBeacon.mock.calls.at(-1)?.[1] as Sent;

let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  sendBeacon.mockClear();
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("reportError", () => {
  it("logs what and the error, and beacons the details to /api/errors", async () => {
    const reportError = await load();
    const error = Object.assign(new TypeError("boom"), { digest: "abc123" });
    reportError("Card failed", error);
    expect(logged).toHaveBeenCalledWith("Card failed", error);
    expect(sendBeacon).toHaveBeenCalledWith("/api/errors", expect.anything());
    expect(lastSent()).toEqual({
      what: "Card failed",
      name: "TypeError",
      message: "boom",
      stack: error.stack,
      digest: "abc123",
      path: "/",
    });
  });

  it("leaves the query out of the path", async () => {
    window.history.replaceState(null, "", "/?mode=analyst&q=secret#x");
    const reportError = await load();
    reportError("Card failed", new Error("boom"));
    expect(lastSent().path).toBe("/");
  });

  it("describes a thrown value that is not an Error", async () => {
    const reportError = await load();
    reportError("Card failed", "just text");
    expect(lastSent()).toMatchObject({
      name: "NonError",
      message: "just text",
    });
  });

  it("cuts a long message and stack to a limit", async () => {
    const reportError = await load();
    const error = new Error("m".repeat(10_000));
    error.stack = "s".repeat(50_000);
    reportError("Card failed", error);
    expect(lastSent().message.length).toBeLessThan(1_000);
    expect(lastSent().stack.length).toBeLessThan(10_000);
  });

  it("always sends something the server accepts, however long the name or path", async () => {
    window.history.replaceState(null, "", "/" + "p".repeat(500));
    const reportError = await load();
    const error = Object.assign(new Error("boom"), {
      digest: "d".repeat(500),
    });
    error.name = "N".repeat(500);
    reportError("w".repeat(500), error);
    expect(errorReportSchema.safeParse(lastSent()).success).toBe(true);
  });

  it("beacons the same error once but logs it every time", async () => {
    const reportError = await load();
    // One place that throws, so every failure has the same stack.
    const fail = () => new Error("poll failed");
    reportError("Live poll failed", fail());
    reportError("Live poll failed", fail());
    reportError("Live poll failed", fail());
    expect(logged).toHaveBeenCalledTimes(3);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
  });

  it("beacons a different error", async () => {
    const reportError = await load();
    reportError("Live poll failed", new Error("one"));
    reportError("Live poll failed", new Error("two"));
    expect(sendBeacon).toHaveBeenCalledTimes(2);
  });

  it("ignores an AbortError", async () => {
    const reportError = await load();
    reportError(
      "Chat answer failed",
      new DOMException("stopped", "AbortError"),
    );
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it("reports a TimeoutError", async () => {
    const reportError = await load();
    reportError("Chat answer failed", new DOMException("slow", "TimeoutError"));
    expect(lastSent().name).toBe("TimeoutError");
  });

  it("finds the digest on the error itself, so no caller can forget it", async () => {
    const reportError = await load();
    reportError(
      "Uncaught error",
      Object.assign(new Error("generic"), { digest: "abc123" }),
    );
    expect(lastSent().digest).toBe("abc123");
  });

  it("beacons two server failures that differ only in their digest", async () => {
    const reportError = await load();
    for (const digest of ["one", "two", "two"])
      reportError(
        "Uncaught error",
        Object.assign(new Error("generic"), { digest }),
      );
    expect(sendBeacon).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an object that can't become text", Object.create(null)],
    ["a stack that isn't text", { name: "E", message: "m", stack: 42 }],
  ])("never throws, and still sends: %s", async (_name, thrown: unknown) => {
    const reportError = await load();
    expect(() => reportError("Card failed", thrown)).not.toThrow();
    expect(errorReportSchema.safeParse(lastSent()).success).toBe(true);
  });
});
