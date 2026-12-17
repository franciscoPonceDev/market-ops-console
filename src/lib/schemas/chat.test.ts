import { describe, expect, it } from "vitest";
import {
  ChatEventSchema,
  ChatRequestSchema,
  QUESTION_MAX_LENGTH,
} from "./chat";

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

describe("ChatRequestSchema", () => {
  it("accepts a bare question, as the contract has it", () => {
    expect(ChatRequestSchema.parse({ question: "Why?" })).toEqual({
      question: "Why?",
    });
  });

  it("keeps the view context when sent", () => {
    const body = {
      question: "Why?",
      context: { period: "2026-03", marketId: "de", productId: "veltrix" },
    };
    expect(ChatRequestSchema.parse(body)).toEqual(body);
  });

  it("rejects a context without a month", () => {
    const body = { context: { marketId: "de" } };
    expect(ChatRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("ChatRequestSchema question length", () => {
  it("takes a question up to the limit and no more", () => {
    const at = "x".repeat(QUESTION_MAX_LENGTH);
    expect(ChatRequestSchema.safeParse({ question: at }).success).toBe(true);
    expect(ChatRequestSchema.safeParse({ question: at + "x" }).success).toBe(
      false,
    );
  });
});
