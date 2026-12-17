import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatEvent } from "@/lib/schemas/chat";
import { sseFrame } from "@/lib/chat/pick-fixture";
import { useChatStream } from "./use-chat-stream";

const IDLE = 120;
const token = (value: string): ChatEvent => ({ type: "token", value });
const done: ChatEvent = {
  type: "done",
  kind: "normal",
  citations: [],
  confidence: "high",
};

/**
 * A server the test drives by hand. fetch is replaced rather than routed through MSW:
 * aborting a half-read response through MSW's socket layer trips an assertion in undici.
 */
class Exchange {
  cancelled = false;
  private controller!: ReadableStreamDefaultController<Uint8Array>;
  readonly body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      this.controller = controller;
    },
  });
  constructor(signal: AbortSignal) {
    signal.addEventListener("abort", () => {
      this.cancelled = true;
      this.controller.error(signal.reason);
    });
  }
  send(...events: ChatEvent[]) {
    for (const event of events)
      this.controller.enqueue(new TextEncoder().encode(sseFrame(event)));
  }
}

const exchanges: Exchange[] = [];
beforeEach(() => {
  exchanges.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      const exchange = new Exchange(init.signal as AbortSignal);
      exchanges.push(exchange);
      return new Response(exchange.body, {
        headers: { "Content-Type": "text/event-stream" },
      });
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const exchange = () =>
  waitFor(() => {
    const found = exchanges[0];
    if (!found) throw new Error("no request");
    return found;
  });

function setup() {
  const hook = renderHook(() => useChatStream({ idleMs: IDLE }));
  return { ...hook, last: () => hook.result.current.turns.at(-1) };
}

describe("useChatStream when the server goes quiet", () => {
  it("ends in an error with Retry, keeping the partial text, and aborts the request", async () => {
    const { result, last } = setup();
    act(() => result.current.ask("Why?"));
    const server = await exchange();
    server.send(token("Partial "));
    await waitFor(() => expect(result.current.status).toBe("streaming"));

    await waitFor(() => expect(result.current.status).toBe("error"), {
      timeout: 2000,
    });
    expect(last()).toMatchObject({ text: "Partial ", status: "error" });
    expect(server.cancelled).toBe(true);
    expect(result.current.busy).toBe(false);
  });

  it("times out a server that never answers at all", async () => {
    const { result } = setup();
    act(() => result.current.ask("Why?"));
    await exchange();
    await waitFor(() => expect(result.current.status).toBe("error"), {
      timeout: 2000,
    });
  });

  it("restarts the clock with each new piece of text", async () => {
    // The clock is the test's, so a slow machine can't make it fail.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const { result } = setup();
      const later = (ms: number) =>
        act(async () => {
          await vi.advanceTimersByTimeAsync(ms);
        });
      act(() => result.current.ask("Why?"));
      await later(0);
      const server = exchanges[0]!;
      // Longer in total than the limit, but never quiet for as long as it.
      for (let i = 0; i < 4; i++) {
        server.send(token(`${i} `));
        await later(IDLE * 0.6);
        expect(result.current.status).toBe("streaming");
      }
      server.send(done);
      await later(0);
      expect(result.current.status).toBe("done");
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves no timer running after done, Stop or unmount", async () => {
    const real = globalThis.setTimeout;
    const live = new Set<unknown>();
    vi.spyOn(globalThis, "setTimeout").mockImplementation(((
      fn: () => void,
      ms?: number,
      ...rest: unknown[]
    ) => {
      const handle = real(
        () => {
          live.delete(handle);
          fn();
        },
        ms,
        ...rest,
      );
      if (ms === IDLE) live.add(handle);
      return handle;
    }) as typeof setTimeout);
    const realClear = globalThis.clearTimeout;
    vi.spyOn(globalThis, "clearTimeout").mockImplementation((handle) => {
      live.delete(handle);
      realClear(handle);
    });

    // Done.
    const first = setup();
    act(() => first.result.current.ask("One"));
    const a = await exchange();
    a.send(token("x"), done);
    await waitFor(() => expect(first.result.current.status).toBe("done"));
    expect(live.size).toBe(0);
    first.unmount();

    // Stop.
    exchanges.length = 0;
    const second = setup();
    act(() => second.result.current.ask("Two"));
    const b = await exchange();
    b.send(token("y"));
    await waitFor(() => expect(second.result.current.status).toBe("streaming"));
    act(() => second.result.current.stop());
    await waitFor(() => expect(live.size).toBe(0));

    // Unmount while waiting.
    exchanges.length = 0;
    const third = setup();
    act(() => third.result.current.ask("Three"));
    await exchange();
    third.unmount();
    await waitFor(() => expect(live.size).toBe(0));
  });
});
