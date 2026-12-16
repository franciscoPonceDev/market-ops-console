// Reference mock streaming endpoint for the Market Operations console assignment.
//
// It fakes an LLM: it matches the incoming question to a fixture and streams the
// answer back token-by-token as Server-Sent Events. No model, no network call,
// fully deterministic. Use it as-is or replace it with your own equivalent; the
// event contract (see CONTRACT.md) is what matters.
//
// Place this at: app/api/chat/route.ts
// Adjust the import below to wherever you put fixtures.json.

import fixtures from "@/data/fixtures.json";
import {
  ChatRequestSchema,
  FixturesSchema,
  type ChatEvent,
  type Fixture,
} from "@/lib/schemas/chat";

// `export const runtime = "nodejs"` removed: Next 16 rejects it under
// cacheComponents, and Node.js is already the default runtime.

const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

function pickFixture(question: string): Fixture {
  const q = question.toLowerCase();
  const hit = list.find((f) => f.keywords.some((k) => q.includes(k)));
  return hit ?? fallback;
}

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => undefined);
  const request = ChatRequestSchema.safeParse(body);
  if (!request.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  const fixture = pickFixture(request.data.question);
  const encoder = new TextEncoder();
  const send = (event: ChatEvent) =>
    encoder.encode(`data: ${JSON.stringify(event)}\n\n`);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Error fixture: emit a single error event and stop.
      if (fixture.kind === "error") {
        controller.enqueue(
          send({
            type: "error",
            message: fixture.error,
          }),
        );
        controller.close();
        return;
      }

      // Stream the answer one whitespace-delimited token at a time.
      const tokens = fixture.answer.text.match(/\S+\s*/g) ?? [];
      for (const value of tokens) {
        controller.enqueue(send({ type: "token", value }));
        await new Promise((r) => setTimeout(r, 35)); // simulate token latency
      }

      // Final event carries the metadata the trust surface renders.
      controller.enqueue(
        send({
          type: "done",
          kind: fixture.kind,
          citations: fixture.answer.citations,
          confidence: fixture.answer.confidence,
        }),
      );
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
