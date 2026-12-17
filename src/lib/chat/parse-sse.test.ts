import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/chat/route";
import fixtures from "@/data/fixtures.json";
import type { ChatEvent } from "@/lib/schemas/chat";
import { parseSSE } from "./parse-sse";

const bytes = (text: string) => new TextEncoder().encode(text);

function streamOf(...chunks: (string | Uint8Array)[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(typeof chunk === "string" ? bytes(chunk) : chunk);
      }
      controller.close();
    },
  });
}

async function read(stream: ReadableStream<Uint8Array>) {
  const events: ChatEvent[] = [];
  for await (const event of parseSSE(stream)) events.push(event);
  return events;
}

const token = (value: string): ChatEvent => ({ type: "token", value });
const frame = (event: unknown) => `data: ${JSON.stringify(event)}\n\n`;

describe("parseSSE", () => {
  it("reads one event", async () => {
    expect(await read(streamOf(frame(token("Three "))))).toEqual([
      token("Three "),
    ]);
  });

  it("reads several events from one chunk", async () => {
    const chunk = frame(token("a ")) + frame(token("b "));
    expect(await read(streamOf(chunk))).toEqual([token("a "), token("b ")]);
  });

  it.each([
    ["LF", "\n"],
    ["CRLF", "\r\n"],
  ])(
    "gives the same events wherever the bytes are split: %s",
    async (_n, eol) => {
      const events = [token("São "), token("− 5 €")];
      const all = bytes(events.map(frame).join("").replaceAll("\n", eol));
      for (let at = 1; at < all.length; at++) {
        const split = streamOf(all.slice(0, at), all.slice(at));
        expect(await read(split), `split at byte ${at}`).toEqual(events);
      }
    },
  );

  it("skips comments, other SSE fields and extra blank lines", async () => {
    const text = `: ping\n\n\n\nevent: message\nid: 1\n${frame(token("a "))}`;
    expect(await read(streamOf(text))).toEqual([token("a ")]);
  });

  it.each([
    ["data that is not JSON", "data: {oops\n\n"],
    ["an unknown event type", frame({ type: "ping" })],
    ["a token without a value", frame({ type: "token" })],
    ["a line that is not an SSE field", 'dta: {"type":"token"}\n\n'],
  ])("throws on %s, after the events before it", async (_name, bad) => {
    const events: ChatEvent[] = [];
    const reading = (async () => {
      for await (const event of parseSSE(streamOf(frame(token("a ")), bad)))
        events.push(event);
    })();
    await expect(reading).rejects.toThrow();
    expect(events).toEqual([token("a ")]);
  });

  it("doesn't quote the answer in the error, which is sent to the logs", async () => {
    const error: unknown = await read(
      streamOf("data: private words\n\n"),
    ).catch((e: unknown) => e);
    expect(String(error)).toContain("Malformed");
    expect(String(error)).not.toContain("private");
  });

  it("drops a last event that was never finished", async () => {
    const cut = frame(token("b ")).trimEnd();
    expect(await read(streamOf(frame(token("a ")), cut))).toEqual([
      token("a "),
    ]);
  });

  it.each([
    ["the consumer stops early", frame(token("a ")), undefined],
    ["an event is malformed", "data: {oops\n\n", expect.any(Error)],
  ])("cancels the stream when %s", async (_name, chunk, failure) => {
    let cancelled = false;
    const open = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(bytes(chunk)),
      cancel: () => {
        cancelled = true;
      },
    });
    const reading = (async () => {
      const events = parseSSE(open);
      await events.next();
      await events.return(undefined);
    })();
    expect(await reading.catch((error: unknown) => error)).toEqual(failure);
    expect(cancelled).toBe(true);
  });

  it("reads what the real route sends", async () => {
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({ question: "Will sales grow next year?" }),
      }),
    );
    if (!response.body) throw new Error("no body");
    const events = await read(response.body);
    const text = events
      .map((e) => (e.type === "token" ? e.value : ""))
      .join("");
    const fixture = fixtures.fixtures.find((f) => f.id === "next-year");
    expect(text).toBe(fixture?.answer.text);
    expect(events.at(-1)).toMatchObject({ type: "done", kind: "abstain" });
  });
});
