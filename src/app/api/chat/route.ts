// Reference mock streaming endpoint for the Market Operations console assignment.
//
// It fakes an LLM: it matches the incoming question to a fixture and streams the
// answer back token-by-token as Server-Sent Events. No model, no network call,
// fully deterministic. Use it as-is or replace it with your own equivalent; the
// event contract (see CONTRACT.md) is what matters.
//
// Place this at: app/api/chat/route.ts
// The fixture lookup lives in lib/chat/pick-fixture.ts so tests can share it.

import { fixtureEvents, pickFixture, sseFrame } from "@/lib/chat/pick-fixture";
import { readCappedBody } from "@/lib/read-capped-body";
import { ChatRequestSchema } from "@/lib/schemas/chat";

// A question of the longest length with every character escaped is about 12 KB.
const MAX_BODY_BYTES = 16 * 1024;

// `export const runtime = "nodejs"` removed: Next 16 rejects it under
// cacheComponents, and Node.js is already the default runtime.

export async function POST(req: Request) {
  const text = await readCappedBody(req, MAX_BODY_BYTES);
  if (text === null)
    return Response.json({ error: "Request too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  const request = ChatRequestSchema.safeParse(body);
  if (!request.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  const events = fixtureEvents(
    pickFixture(request.data.question, request.data.context),
  );
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(sseFrame(event)));
        if (event.type === "token") await new Promise((r) => setTimeout(r, 35)); // simulate token latency
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
