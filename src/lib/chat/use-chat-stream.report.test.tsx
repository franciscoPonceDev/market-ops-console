import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import type { ChatEvent } from "@/lib/schemas/chat";
import { manualChat } from "@/mocks/chat";
import { server } from "@/mocks/server";
import { useChatStream } from "./use-chat-stream";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const QUESTION = "What is the secret plan for Germany?";
const token = (value: string): ChatEvent => ({ type: "token", value });

beforeEach(() => vi.mocked(reportError).mockClear());
afterEach(() => vi.unstubAllGlobals());

function setup(idleMs?: number) {
  const hook = renderHook(() => useChatStream({ idleMs }));
  const reaches = (status: string) =>
    waitFor(() => expect(hook.result.current.status).toBe(status));
  return { ...hook, reaches };
}

/** Everything that was reported, as text, to check the question isn't in it. */
const reportedText = () =>
  JSON.stringify(
    vi
      .mocked(reportError)
      .mock.calls.map(([what, error]) => [
        what,
        error instanceof Error ? error.message : error,
      ]),
  );

describe("useChatStream reporting", () => {
  it("reports a response that is not OK, with its status", async () => {
    server.use(
      http.post("*/api/chat", () => new HttpResponse(null, { status: 503 })),
    );
    const { result, reaches } = setup();
    act(() => result.current.ask(QUESTION));
    await reaches("error");
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Chat answer rejected",
      new Error("HTTP 503"),
    );
    expect(reportedText()).not.toContain("secret plan");
  });

  it("reports an answer that was cut short", async () => {
    const chat = manualChat();
    server.use(chat.handler);
    const { result, reaches } = setup();
    act(() => result.current.ask(QUESTION));
    const exchange = await waitFor(() => {
      const found = chat.exchanges[0];
      if (!found) throw new Error("no request");
      return found;
    });
    exchange.send(token("Partial "));
    exchange.close();
    await reaches("error");
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Chat answer cut short",
      expect.any(Error),
    );
    expect(reportedText()).not.toContain("secret plan");
  });

  it("reports a server that went quiet", async () => {
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) =>
          init.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          ),
        ),
    );
    const { result, reaches } = setup(50);
    act(() => result.current.ask(QUESTION));
    await reaches("error");
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Chat answer stalled",
      expect.any(Error),
    );
    expect(reportedText()).not.toContain("secret plan");
  });

  it("does not report pressing Stop", async () => {
    const chat = manualChat();
    server.use(chat.handler);
    const { result, reaches } = setup();
    act(() => result.current.ask(QUESTION));
    const exchange = await waitFor(() => {
      const found = chat.exchanges[0];
      if (!found) throw new Error("no request");
      return found;
    });
    exchange.send(token("Partial "));
    await reaches("streaming");
    act(() => result.current.stop());
    await waitFor(() => expect(exchange.cancelled).toBe(true));
    expect(reportError).not.toHaveBeenCalled();
  });

  it("does not report the demo's forced error, which is a normal event", async () => {
    const chat = manualChat();
    server.use(chat.handler);
    const { result, reaches } = setup();
    act(() => result.current.ask(QUESTION));
    const exchange = await waitFor(() => {
      const found = chat.exchanges[0];
      if (!found) throw new Error("no request");
      return found;
    });
    exchange.send(token("Bad "), { type: "error", message: "forced" });
    await reaches("error");
    expect(reportError).not.toHaveBeenCalled();
  });
});
