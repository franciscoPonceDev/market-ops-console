// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ChatEventSchema, type ChatEvent } from "@/lib/schemas/chat";
import { POST } from "./route";

function post(body: string) {
  return POST(
    new Request("http://localhost/api/chat", { method: "POST", body }),
  );
}

async function events(res: Response): Promise<ChatEvent[]> {
  const text = await res.text();
  return text
    .split("\n\n")
    .filter(Boolean)
    .map((line) => ChatEventSchema.parse(JSON.parse(line.slice(6))));
}

describe("POST /api/chat", () => {
  it("streams the default fixture for an empty object", async () => {
    const all = await events(await post("{}"));
    expect(all.at(-1)).toMatchObject({
      type: "done",
      kind: "low_confidence",
      citations: [],
    });
    expect(all.length).toBeGreaterThan(1);
  });

  it("emits a single error event for the error fixture", async () => {
    const all = await events(
      await post(JSON.stringify({ question: "force error" })),
    );
    expect(all).toEqual([{ type: "error", message: expect.any(String) }]);
  });

  it.each([
    ["non-JSON", "not json"],
    ["null", "null"],
    ["a numeric question", JSON.stringify({ question: 5 })],
  ])("answers 400 for %s", async (_name, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
  });
});
