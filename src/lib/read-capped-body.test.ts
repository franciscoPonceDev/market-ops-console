// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readCappedBody } from "./read-capped-body";

describe("readCappedBody", () => {
  it("keeps a character that arrives split across two chunks", async () => {
    // The euro sign is three bytes; cut it after the first.
    const bytes = new TextEncoder().encode("a\u20acb");
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 2));
        controller.enqueue(bytes.slice(2));
        controller.close();
      },
    });
    const request = new Request("http://localhost/", {
      method: "POST",
      body,
      duplex: "half",
    } as RequestInit);
    expect(await readCappedBody(request, 100)).toBe("a\u20acb");
  });
});
