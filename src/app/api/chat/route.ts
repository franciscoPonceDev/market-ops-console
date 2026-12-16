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
import { ChatRequestSchema } from "@/lib/schemas/chat";

// `export const runtime = "nodejs"` removed: Next 16 rejects it under
// cacheComponents, and Node.js is already the default runtime.

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => undefined);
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
