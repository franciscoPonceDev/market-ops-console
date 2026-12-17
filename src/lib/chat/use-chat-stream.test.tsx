import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatEvent } from "@/lib/schemas/chat";
import { manualChat, type Exchange } from "@/mocks/chat";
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

  it("closes the request after the final event, even if the server doesn't", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    const server = await exchange();
    server.send(token("Hi."), done);
    await reaches("done");
    await waitFor(() => expect(server.cancelled).toBe(true));
  });

  it("ignores blank questions, and a second one while busy", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("   "));
    expect(result.current.turns).toEqual([]);

    act(() => {
      result.current.ask("First");
      result.current.ask("Second");
    });
    (await exchange()).send(token("Hi."), done);
    await reaches("done");
    expect(result.current.turns.map((t) => t.question)).toEqual(["First"]);
    expect(chat.exchanges).toHaveLength(1);
  });

  it("keeps earlier turns when another question is asked", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send(token("Hi."), done);
    await reaches("done");
    act(() => result.current.ask("Second"));
    (await exchange(1)).send(token("Hi."), done);
    await reaches("done");
    expect(result.current.turns.map((t) => t.question)).toEqual([
      "First",
      "Second",
    ]);
  });
});

describe("useChatStream stopping", () => {
  it("keeps the partial text, closes the request and ignores late events", async () => {
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    const first = await exchange();
    first.send(token("Partial "));
    await reaches("streaming");

    act(() => result.current.stop());
    expect(last()).toMatchObject({ status: "aborted", text: "Partial " });
    await waitFor(() => expect(first.cancelled).toBe(true));

    // A new question can start at once, and the old answer can't leak into it.
    act(() => result.current.ask("Second"));
    const second = await exchange(1);
    second.send(token("New"), done);
    await reaches("done");
    expect(result.current.turns).toMatchObject([
      { status: "aborted", text: "Partial " },
      { status: "done", text: "New" },
    ]);
  });

  it("leaves a question asked right after the stop alone", async () => {
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    const first = await exchange();
    first.send(token("Partial "));
    await reaches("streaming");

    act(() => {
      result.current.stop();
      result.current.ask("Second");
    });
    const second = await exchange(1);
    await waitFor(() => expect(first.cancelled).toBe(true));
    second.send(token("New"));
    await reaches("streaming");
    expect(last()).toMatchObject({ question: "Second", text: "New" });

    act(() => result.current.stop());
    await waitFor(() => expect(second.cancelled).toBe(true));
  });

  it("works before the answer starts", async () => {
    const { result, last } = setup();
    act(() => {
      result.current.ask("First");
      result.current.stop();
    });
    expect(last()).toMatchObject({ status: "aborted", text: "" });
  });

  it("does nothing when no answer is in progress", async () => {
    const { result, reaches } = setup();
    act(() => result.current.stop());
    expect(result.current.turns).toEqual([]);
    act(() => result.current.ask("First"));
    (await exchange()).send(token("Hi."), done);
    await reaches("done");
    act(() => result.current.stop());
    expect(result.current.status).toBe("done");
  });
});

describe("useChatStream failures", () => {
  it("shows the message of an error event", async () => {
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send({ type: "error", message: "Timed out" });
    await reaches("error");
    expect(last()).toMatchObject({ message: "Timed out", text: "" });
  });

  it.each<[string, (exchange: Exchange) => void]>([
    ["a final event of kind error", (e) => e.send({ ...done, kind: "error" })],
    ["a malformed event", (e) => e.raw("data: {oops\n\n")],
    ["a lost connection", (e) => e.breakConnection()],
    ["a stream that ends without a final event", (e) => e.close()],
  ])("fails on %s and keeps the partial text", async (_name, breakIt) => {
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    const server = await exchange();
    server.send(token("Partial "));
    await reaches("streaming");
    breakIt(server);
    await reaches("error");
    expect(last()).toMatchObject({
      text: "Partial ",
      message: "The answer was cut short. Please try again.",
    });
  });

  it.each(["normal", "low_confidence"] as const)(
    "fails when a %s answer ends without any text",
    async (kind) => {
      const { result, last, reaches } = setup();
      act(() => result.current.ask("First"));
      (await exchange()).send(token(" \n"), { ...done, kind });
      await reaches("error");
      expect(last()).toMatchObject({
        message: "No answer arrived. Please try again.",
      });
    },
  );

  it("accepts an abstain without text, which has its own notice", async () => {
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send({ ...done, kind: "abstain" });
    await reaches("done");
    expect(last()).toMatchObject({ kind: "abstain", text: "" });
  });

  it.each([
    [
      "a 500",
      () => new HttpResponse(null, { status: 500 }),
      "The assistant ran into a problem. Please try again.",
    ],
    [
      "a network failure",
      () => HttpResponse.error(),
      "The assistant couldn't be reached. Please try again.",
    ],
  ])("fails when the request gets %s", async (_name, respond, message) => {
    server.use(http.post("*/api/chat", respond));
    const { result, last, reaches } = setup();
    act(() => result.current.ask("First"));
    await reaches("error");
    expect(last()).toMatchObject({ text: "", message });
  });
});

describe("useChatStream logging", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs why an answer failed", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).raw("oops\n\n");
    await reaches("error");
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "Chat answer failed",
      new Error("Malformed stream line"),
    );
  });

  it("logs nothing when the reader stops", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    const server = await exchange();
    server.send(token("Partial "));
    await reaches("streaming");
    act(() => result.current.stop());
    await waitFor(() => expect(server.cancelled).toBe(true));
    expect(log).not.toHaveBeenCalled();
  });
});

describe("useChatStream retry", () => {
  it("asks the same question again in place of the failed turn", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send(token("Bad "), { type: "error", message: "x" });
    await reaches("error");

    act(() => result.current.retry());
    expect(result.current.turns).toMatchObject([
      { question: "First", status: "connecting", text: "" },
    ]);
    const second = await exchange(1);
    expect(second.question).toBe("First");
    second.send(token("Good"), done);
    await reaches("done");
    expect(result.current.turns).toMatchObject([{ text: "Good" }]);
  });

  it("does nothing unless the last turn failed", async () => {
    const { result, reaches } = setup();
    act(() => result.current.ask("First"));
    (await exchange()).send(token("Hi."), done);
    await reaches("done");
    act(() => result.current.retry());
    expect(result.current.status).toBe("done");
    expect(result.current.turns).toHaveLength(1);
  });
});

describe("useChatStream unmounting", () => {
  it("closes the request", async () => {
    const { result, unmount, reaches } = setup();
    act(() => result.current.ask("First"));
    const server = await exchange();
    server.send(token("Partial "));
    await reaches("streaming");
    unmount();
    await waitFor(() => expect(server.cancelled).toBe(true));
  });
});
