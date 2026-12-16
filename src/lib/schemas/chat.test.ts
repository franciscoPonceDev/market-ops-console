import { describe, expect, it } from "vitest";
import { ChatEventSchema } from "./chat";

describe("ChatEventSchema", () => {
  it.each([
    ["token", { type: "token", value: "Three " }],
    [
      "done",
      {
        type: "done",
        kind: "normal",
        citations: [{ marketId: "de", period: "2026-03", label: "Germany" }],
        confidence: "high",
      },
    ],
    ["error", { type: "error", message: "boom" }],
  ])("parses a %s event", (_name, event) => {
    expect(ChatEventSchema.parse(event)).toEqual(event);
  });

  const done = {
    type: "done",
    kind: "normal",
    citations: [],
    confidence: "high",
  };

  it.each([
    ["unknown type", { type: "ping" }],
    ["token without a value", { type: "token" }],
    ["unknown kind", { ...done, kind: "maybe" }],
    ["unknown confidence", { ...done, confidence: "certain" }],
    ["non-string citation id", { ...done, citations: [{ marketId: 1 }] }],
  ])("rejects: %s", (_name, event) => {
    expect(ChatEventSchema.safeParse(event).success).toBe(false);
  });

  // One bad reference must not cost the whole answer; the UI shows it as unmatched.
  it("accepts a malformed citation period", () => {
    const event = { ...done, citations: [{ period: "May" }] };
    expect(ChatEventSchema.parse(event)).toEqual(event);
  });
});
