import { afterEach, describe, expect, it, vi } from "vitest";
import { sendBeacon } from "./send-beacon";

afterEach(() => vi.unstubAllGlobals());

describe("sendBeacon", () => {
  it("sends the body as JSON to the path", async () => {
    const send = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon: send });
    sendBeacon("/api/errors", { what: "x" });
    expect(send).toHaveBeenCalledOnce();
    const [path, blob] = send.mock.calls[0] as unknown as [string, Blob];
    expect(path).toBe("/api/errors");
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await blob.text())).toEqual({ what: "x" });
  });

  it("does nothing where sendBeacon is missing", () => {
    vi.stubGlobal("navigator", {});
    expect(() => sendBeacon("/api/errors", {})).not.toThrow();
  });

  it("never throws, even when sending does", () => {
    vi.stubGlobal("navigator", {
      sendBeacon: () => {
        throw new Error("blocked");
      },
    });
    expect(() => sendBeacon("/api/errors", {})).not.toThrow();
  });
});
