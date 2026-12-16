import { http, HttpResponse } from "msw";
import { ChatRequestSchema, type ChatEvent } from "@/lib/schemas/chat";

/** A chat endpoint the test drives by hand, one exchange per request. */
export function manualChat() {
  const exchanges: Exchange[] = [];
  const handler = http.post("*/api/chat", async ({ request }) => {
    const { question } = ChatRequestSchema.parse(await request.json());
    const exchange = new Exchange(question);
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

  constructor(readonly question: string) {}

  raw(text: string) {
    this.controller?.enqueue(new TextEncoder().encode(text));
  }

  send(...events: ChatEvent[]) {
    for (const event of events) this.raw(`data: ${JSON.stringify(event)}\n\n`);
  }

  close() {
    this.controller?.close();
  }

  breakConnection() {
    this.controller?.error(new TypeError("network error"));
  }
}
