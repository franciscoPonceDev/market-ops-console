import { http, HttpResponse } from "msw";
import { fixtureEvents, pickFixture, sseFrame } from "@/lib/chat/pick-fixture";
import {
  ChatRequestSchema,
  type ChatEvent,
  type ViewContext,
} from "@/lib/schemas/chat";

/** The real fixtures, sent all at once. */
export const fixtureChat = http.post("*/api/chat", async ({ request }) => {
  const { question, context } = ChatRequestSchema.parse(await request.json());
  const events = fixtureEvents(pickFixture(question, context));
  return new HttpResponse(events.map(sseFrame).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
});

/** A chat endpoint the test drives by hand, one exchange per request. */
export function manualChat() {
  const exchanges: Exchange[] = [];
  const handler = http.post("*/api/chat", async ({ request }) => {
    const { question, context } = ChatRequestSchema.parse(await request.json());
    const exchange = new Exchange(question, context);
    exchanges.push(exchange);
    return new HttpResponse(exchange.body, {
      headers: { "Content-Type": "text/event-stream" },
    });
  });
  return { exchanges, handler };
}

export class Exchange {
  cancelled = false;
  private controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  readonly body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      this.controller = controller;
    },
    cancel: () => {
      this.cancelled = true;
    },
  });

  constructor(
    readonly question: string,
    readonly context?: ViewContext,
  ) {}

  raw(text: string) {
    this.controller?.enqueue(new TextEncoder().encode(text));
  }

  send(...events: ChatEvent[]) {
    for (const event of events) this.raw(sseFrame(event));
  }

  close() {
    this.controller?.close();
  }

  breakConnection() {
    this.controller?.error(new TypeError("network error"));
  }
}
