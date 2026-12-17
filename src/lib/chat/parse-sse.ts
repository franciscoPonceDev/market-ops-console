import { ChatEventSchema, type ChatEvent } from "@/lib/schemas/chat";

const IGNORED_LINE = /^(:|(event|id|retry)(:|$)|$)/;

/** JSON.parse's own error quotes the text, and errors are sent to the logs. */
function parseData(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    throw new Error("Malformed stream data");
  }
}

/** The event in one block of lines, or null if the block carries no data. */
function parseBlock(block: string): ChatEvent | null {
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith("data:")) data.push(line.slice(5));
    // Stricter than the SSE spec: skipping a damaged line could hide lost text.
    else if (!IGNORED_LINE.test(line)) throw new Error("Malformed stream line");
  }
  if (data.length === 0) return null;
  return ChatEventSchema.parse(parseData(data.join("\n")));
}

/**
 * Reads the chat stream as validated events. Throws on anything malformed, and
 * drops a last event that has no closing blank line, as the SSE spec says.
 */
export async function* parseSSE(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatEvent> {
  const decoder = new TextDecoder();
  const reader = stream.getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";
      for (const block of blocks) {
        const event = parseBlock(block);
        if (event) yield event;
      }
    }
  } finally {
    // Also runs when the consumer leaves early. A failed stream rejects here too,
    // but the read above has already thrown that error.
    await reader.cancel().catch(() => undefined);
  }
}
