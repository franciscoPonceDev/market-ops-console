import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import type { ChatEvent } from "@/lib/schemas/chat";
import { manualChat } from "@/mocks/chat";
import { server } from "@/mocks/server";
import { useChatStream } from "./use-chat-stream";

const token = (value: string): ChatEvent => ({ type: "token", value });
const done: ChatEvent = {
  type: "done",
  kind: "normal",
  citations: [{ marketId: "de" }],
  confidence: "high",
};

let chat: ReturnType<typeof manualChat>;
beforeEach(() => {
  chat = manualChat();
  server.use(chat.handler);
});

async function exchange(index = 0) {
  return waitFor(() => {
    const found = chat.exchanges[index];
    if (!found) throw new Error(`no request ${index}`);
    return found;
  });
}

function setup() {
  const { result, unmount } = renderHook(() => useChatStream(), {
    wrapper: StrictMode,
  });
  const last = () => result.current.turns.at(-1);
  const reaches = (status: string) =>
    waitFor(() => expect(result.current.status).toBe(status));
  return { result, unmount, last, reaches };
}

describe("useChatStream asking", () => {
  it("goes from idle to done, joining the tokens exactly", async () => {
    const { result, last, reaches } = setup();
    expect(result.current).toMatchObject({ status: "idle", turns: [] });

    act(() => result.current.ask("  Why?  "));
    expect(result.current.status).toBe("connecting");
    const server = await exchange();
    expect(server.question).toBe("Why?");

    server.send(token("One \n\n"));
    await reaches("streaming");
    expect(last()).toMatchObject({ question: "Why?", text: "One \n\n" });

    server.send(token("two."), done);
    await reaches("done");
    expect(last()).toMatchObject({
      text: "One \n\ntwo.",
      kind: "normal",
      citations: [{ marketId: "de" }],
      confidence: "high",
    });
  });

  it("ignores blank questions, and a second one while busy", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("   "));
    expect(result.current.turns).toEqual([]);

    act(() => {
      result.current.ask("First");
      result.current.ask("Second");
    });
    (await exchange()).send(done);
    await reaches("done");
    expect(result.current.turns.map((t) => t.question)).toEqual(["First"]);
    expect(chat.exchanges).toHaveLength(1);
  });

  it("keeps earlier turns when another question is asked", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send(done);
    await reaches("done");
    act(() => result.current.ask("Second"));
    (await exchange(1)).send(done);
    await reaches("done");
    expect(result.current.turns.map((t) => t.question)).toEqual([
      "First",
      "Second",
    ]);
  });
});
