import { describe, expect, it } from "vitest";
import { savedChatSchema } from "./chat-history";

const done = {
  id: 0,
  question: "Why?",
  text: "Because.",
  status: "done",
  kind: "normal",
  citations: [{ marketId: "de" }],
  confidence: "high",
};

describe("savedChatSchema", () => {
  it("reads a chat with a finished, a failed and a stopped turn", () => {
    const chat = {
      id: "a",
      updatedAt: 5,
      turns: [
        done,
        { id: 1, question: "Q", text: "", status: "error", message: "Nope" },
        { id: 2, question: "Q", text: "Part", status: "aborted" },
      ],
    };
    expect(savedChatSchema.parse(chat)).toEqual(chat);
  });

  it("rejects a turn still in progress, because those are saved as stopped", () => {
    for (const status of ["connecting", "streaming"]) {
      const turns = [{ id: 0, question: "Q", text: "Half", status }];
      expect(
        savedChatSchema.safeParse({ id: "a", updatedAt: 1, turns }).success,
      ).toBe(false);
    }
  });

  it("keeps the view a question was asked from", () => {
    const context = { period: "2026-03", marketId: "de" };
    const parsed = savedChatSchema.parse({
      id: "a",
      updatedAt: 1,
      turns: [{ ...done, context }],
    });
    expect(parsed.turns[0]).toMatchObject({ context });
  });

  it("rejects what is not a chat", () => {
    for (const bad of [
      null,
      "x",
      { id: "a", updatedAt: 1, turns: [] },
      { id: "a", updatedAt: "now", turns: [done] },
      { id: "a", updatedAt: 1, turns: [{ ...done, confidence: "huge" }] },
    ])
      expect(savedChatSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects a date a Date can't hold, so listing never throws", () => {
    for (const updatedAt of [1e20, -1e20, 8.64e15 + 1])
      expect(
        savedChatSchema.safeParse({ id: "a", updatedAt, turns: [done] })
          .success,
      ).toBe(false);
    expect(
      savedChatSchema.safeParse({ id: "a", updatedAt: 8.64e15, turns: [done] })
        .success,
    ).toBe(true);
  });

  it("needs each turn id to be a non-negative safe integer", () => {
    for (const id of [-1, 1.5, 2 ** 53, 1e20])
      expect(
        savedChatSchema.safeParse({
          id: "a",
          updatedAt: 1,
          turns: [{ ...done, id }],
        }).success,
      ).toBe(false);
  });
});
