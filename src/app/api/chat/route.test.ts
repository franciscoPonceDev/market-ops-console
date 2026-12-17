// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import data from "@/data/fixtures.json";
import {
  ChatEventSchema,
  QUESTION_MAX_LENGTH,
  FixturesSchema,
  type ChatEvent,
} from "@/lib/schemas/chat";
import { POST } from "./route";

const fixtures = FixturesSchema.parse(data);
// The default has no keywords, so it's asked with an empty question.
const answered = [fixtures.default, ...fixtures.fixtures].filter(
  ({ kind }) => kind !== "error",
);

afterEach(() => vi.useRealTimers());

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

  it.each(answered.map((fixture) => [fixture.id, fixture] as const))(
    "streams the %s fixture word for word, with its metadata",
    async (_id, { keywords, kind, answer }) => {
      vi.useFakeTimers();
      const response = await post(
        JSON.stringify({ question: keywords[0] ?? "" }),
      );
      const reading = events(response);
      await vi.runAllTimersAsync();
      const all = await reading;
      const text = all.map((e) => (e.type === "token" ? e.value : "")).join("");
      expect(text).toBe(answer.text);
      expect(all.at(-1)).toEqual({
        type: "done",
        kind,
        citations: answer.citations,
        confidence: answer.confidence,
      });
    },
  );

  it("answers from the view context when the question only says here", async () => {
    vi.useFakeTimers();
    const response = await post(
      JSON.stringify({
        question: "Why is it down here?",
        context: { marketId: "de", period: "2026-05" },
      }),
    );
    const reading = events(response);
    await vi.runAllTimersAsync();
    expect((await reading).at(-1)).toMatchObject({
      type: "done",
      citations: expect.arrayContaining([
        expect.objectContaining({ marketId: "de", period: "2026-03" }),
      ]),
    });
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

describe("POST /api/chat limits", () => {
  it("answers 413 to a body that is too big, however it is described", async () => {
    const res = await post(JSON.stringify({ question: "x".repeat(200_000) }));
    expect(res.status).toBe(413);
  });

  it("answers 400 to a question over the limit", async () => {
    const res = await post(
      JSON.stringify({ question: "x".repeat(QUESTION_MAX_LENGTH + 1) }),
    );
    expect(res.status).toBe(400);
  });

  it("answers a question at the limit, even one that escapes to the most bytes", async () => {
    // Control characters take six bytes each once written as JSON.
    const res = await post(
      JSON.stringify({ question: "\u0001".repeat(QUESTION_MAX_LENGTH) }),
    );
    expect(res.status).toBe(200);
  });
});
