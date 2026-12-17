// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_MESSAGE,
  MAX_PATH,
  MAX_STACK,
  MAX_WHAT,
} from "@/lib/schemas/telemetry";
import * as route from "./route";
import { POST } from "./route";

const report = {
  what: "Card failed",
  name: "TypeError",
  message: "boom",
  stack: "TypeError: boom\n    at card",
  digest: "abc123",
  path: "/",
};

const post = (body: BodyInit | null, headers?: HeadersInit) =>
  POST(
    new Request("http://localhost/api/errors", {
      method: "POST",
      body,
      headers,
      // Needed to send a stream.
      duplex: "half",
    } as RequestInit),
  );

/** Chunks that arrive one by one, with no Content-Length. */
function streamOf(...chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

afterEach(() => vi.restoreAllMocks());

describe("POST /api/errors", () => {
  it("answers 204 and logs one JSON line", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await post(JSON.stringify(report));
    expect(res.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    const line = log.mock.calls[0]?.[0] as string;
    expect(JSON.parse(line)).toEqual({ type: "client-error", ...report });
    expect(line).not.toContain("\n");
  });

  it("takes a report at every limit, in three-byte characters", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    // The euro sign is three bytes, so the body is far past the limits counted in characters.
    const full = (max: number) => "€".repeat(max);
    const biggest = {
      what: full(MAX_WHAT),
      name: full(MAX_WHAT),
      message: full(MAX_MESSAGE),
      stack: full(MAX_STACK),
      digest: full(MAX_WHAT),
      path: full(MAX_PATH),
    };
    const body = JSON.stringify(biggest);
    expect(new TextEncoder().encode(body).byteLength).toBeGreaterThan(5_000);
    expect((await post(body)).status).toBe(204);
  });

  it("accepts a report with no digest", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const noDigest = { ...report, digest: undefined };
    expect((await post(JSON.stringify(noDigest))).status).toBe(204);
  });

  it.each([
    ["not JSON", "{nope"],
    ["an extra field", JSON.stringify({ ...report, extra: 1 })],
    ["a missing field", JSON.stringify({ ...report, message: undefined })],
    ["a wrong type", JSON.stringify({ ...report, path: 3 })],
    [
      "a message past the limit",
      JSON.stringify({ ...report, message: "m".repeat(501) }),
    ],
    ["an array", "[]"],
  ])("answers 400 for %s", async (_, body) => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    expect((await post(body)).status).toBe(400);
    expect(log).not.toHaveBeenCalled();
  });

  it("answers 413 when the body is too big, counting what it reads", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    // No Content-Length, as with a chunked upload.
    const res = await post(streamOf("x".repeat(10_000), "x".repeat(10_000)));
    expect(res.status).toBe(413);
    expect(log).not.toHaveBeenCalled();
  });

  it("does not trust a Content-Length that is too small", async () => {
    const res = await post(streamOf("x".repeat(40_000)), {
      "Content-Length": "10",
    });
    expect(res.status).toBe(413);
  });

  it("is POST only", () => {
    expect(Object.keys(route).filter((name) => /^[A-Z]+$/.test(name))).toEqual([
      "POST",
    ]);
  });
});
