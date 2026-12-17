import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { ChatEvent } from "@/lib/schemas/chat";
import { manualChat } from "@/mocks/chat";
import { server } from "@/mocks/server";
import { useChatStream, type Turn } from "./use-chat-stream";

const token = (value: string): ChatEvent => ({ type: "token", value });
const saved: Turn[] = [
  {
    id: 7,
    question: "Old",
    context: undefined,
    text: "Answer",
    status: "aborted",
  },
  {
    id: 8,
    question: "Older",
    context: undefined,
    text: "More",
    status: "done",
    kind: "normal",
    citations: [],
    confidence: "high",
  },
];

let chat: ReturnType<typeof manualChat>;
beforeEach(() => {
  chat = manualChat();
  server.use(chat.handler);
});
const exchange = (index = 0) =>
  waitFor(() => {
    const found = chat.exchanges[index];
    if (!found) throw new Error("no request");
    return found;
  });

describe("useChatStream replace", () => {
  it("swaps the turns for a saved chat, or for none", () => {
    const { result } = renderHook(() => useChatStream());
    act(() => result.current.replace(saved));
    expect(result.current.turns).toEqual(saved);
    expect(result.current.status).toBe("done");
    act(() => result.current.replace([]));
    expect(result.current.turns).toEqual([]);
    expect(result.current.status).toBe("idle");
  });

  it("stops a running answer first, and ignores its late events", async () => {
    const { result } = renderHook(() => useChatStream());
    act(() => result.current.ask("Now"));
    const running = await exchange();
    running.send(token("Part"));
    await waitFor(() => expect(result.current.status).toBe("streaming"));

    act(() => result.current.replace(saved));
    expect(result.current.turns).toEqual(saved);
    await waitFor(() => expect(running.cancelled).toBe(true));
    expect(result.current.busy).toBe(false);
    expect(result.current.turns).toEqual(saved);
  });

  it("keeps new turn ids clear of the loaded ones, and continues the chat", async () => {
    const { result } = renderHook(() => useChatStream());
    act(() => result.current.replace(saved));
    act(() => result.current.ask("Next"));
    await exchange();
    const ids = result.current.turns.map((turn) => turn.id);
    expect(ids).toEqual([7, 8, 9]);
    expect(new Set(ids).size).toBe(3);
  });
});
