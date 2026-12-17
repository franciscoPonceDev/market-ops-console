// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { acceptBeacon } from "./accept-beacon";

const accept = (init: RequestInit) =>
  acceptBeacon(
    new Request("http://localhost/api/x", {
      method: "POST",
      // Needed to send a stream.
      duplex: "half",
      ...init,
    } as RequestInit),
    { type: "x", schema: z.strictObject({ a: z.number() }), maxBytes: 10 },
  );

afterEach(() => vi.restoreAllMocks());

describe("acceptBeacon", () => {
  it.each(["cross-site", "same-site"])(
    "refuses a page on another site, and logs nothing: %s",
    async (site) => {
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      const res = await accept({
        body: '{"a":1}',
        headers: { "Sec-Fetch-Site": site },
      });
      expect(res.status).toBe(403);
      expect(log).not.toHaveBeenCalled();
    },
  );

  it("takes this site's own beacon", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await accept({
      body: '{"a":1}',
      headers: { "Sec-Fetch-Site": "same-origin" },
    });
    expect(res.status).toBe(204);
  });

  it("answers 400 when the connection drops halfway", async () => {
    const body = new ReadableStream({
      start: (controller) => controller.error(new Error("gone")),
    });
    expect((await accept({ body })).status).toBe(400);
  });

  it("answers 413 even when the rest of the body can't be cancelled", async () => {
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(new Uint8Array(20)),
      cancel: () => {
        throw new Error("gone");
      },
    });
    expect((await accept({ body })).status).toBe(413);
  });
});
