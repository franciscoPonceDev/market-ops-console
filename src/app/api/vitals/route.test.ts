// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import * as route from "./route";
import { POST } from "./route";

const vital = {
  id: "v5-1700000000000-1234567890123",
  name: "LCP",
  value: 1234.5,
  rating: "good",
  navigationType: "navigate",
  path: "/",
};

const post = (body: BodyInit) =>
  POST(
    new Request("http://localhost/api/vitals", {
      method: "POST",
      body,
      // Needed to send a stream.
      duplex: "half",
    } as RequestInit),
  );

afterEach(() => vi.restoreAllMocks());

describe("POST /api/vitals", () => {
  it("answers 204 and logs one JSON line", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await post(JSON.stringify(vital));
    expect(res.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(log.mock.calls[0]?.[0] as string)).toEqual({
      type: "web-vital",
      ...vital,
    });
  });

  it.each(["CLS", "FCP", "INP", "LCP", "TTFB"])("accepts %s", async (name) => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect((await post(JSON.stringify({ ...vital, name }))).status).toBe(204);
  });

  it.each([
    "navigate",
    "reload",
    "prerender",
    "back-forward",
    "back-forward-cache",
    "restore",
    "soft-navigation",
  ])("accepts the navigation type %s", async (navigationType) => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect(
      (await post(JSON.stringify({ ...vital, navigationType }))).status,
    ).toBe(204);
  });

  it.each([
    ["an unknown metric", { ...vital, name: "FID" }],
    ["an unknown navigation type", { ...vital, navigationType: "teleport" }],
    ["an unknown rating", { ...vital, rating: "great" }],
    ["a value that is not a number", { ...vital, value: "1" }],
    ["an infinite value", { ...vital, value: 1e999 }],
    ["an extra field", { ...vital, extra: 1 }],
    ["a missing field", { ...vital, id: undefined }],
  ])("answers 400 for %s", async (_, body) => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    expect((await post(JSON.stringify(body))).status).toBe(400);
    expect(log).not.toHaveBeenCalled();
  });

  it("answers 400 for text that is not JSON", async () => {
    expect((await post("{nope")).status).toBe(400);
  });

  it("answers 413 for a body that is too big", async () => {
    const res = await post(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("x".repeat(9_000)));
          controller.close();
        },
      }),
    );
    expect(res.status).toBe(413);
  });

  it("is POST only", () => {
    expect(Object.keys(route).filter((name) => /^[A-Z]+$/.test(name))).toEqual([
      "POST",
    ]);
  });
});
