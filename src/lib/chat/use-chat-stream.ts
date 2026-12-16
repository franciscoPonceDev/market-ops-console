import { useCallback, useReducer, useRef } from "react";
import type { ChatEvent } from "@/lib/schemas/chat";
import { parseSSE } from "./parse-sse";

type DoneEvent = Extract<ChatEvent, { type: "done" }>;

/** One question and its answer so far. */
export type Turn = { id: number; question: string; text: string } & (
  | { status: "connecting" | "streaming" | "aborted" }
  | ({ status: "done" } & Omit<DoneEvent, "type">)
);

export type ChatStatus = "idle" | Turn["status"];

type Action =
  | { type: "asked"; id: number; question: string }
  | { type: "received"; id: number; event: ChatEvent }
  | { type: "stopped" };

function receive(turn: Turn, event: ChatEvent): Turn {
  const { id, question, text } = turn;
  switch (event.type) {
    case "token":
      return { id, question, text: text + event.value, status: "streaming" };
    case "done": {
      const { kind, citations, confidence } = event;
      return {
        id,
        question,
        text,
        status: "done",
        kind,
        citations,
        confidence,
      };
    }
    case "error":
      return turn;
  }
}

const inProgress = ({ status }: Turn) =>
  status === "connecting" || status === "streaming";

function reducer(turns: Turn[], action: Action): Turn[] {
  switch (action.type) {
    case "asked": {
      const { id, question } = action;
      return [...turns, { id, question, text: "", status: "connecting" }];
    }
    case "received":
      return turns.map((turn) =>
        turn.id === action.id && inProgress(turn)
          ? receive(turn, action.event)
          : turn,
      );
    case "stopped":
      return turns.map((turn) =>
        inProgress(turn) ? { ...turn, status: "aborted" } : turn,
      );
  }
}

export function useChatStream() {
  const [turns, dispatch] = useReducer(reducer, []);
  const nextId = useRef(0);
  // Set while an answer is in progress. A ref, so two quick asks can't both start.
  const active = useRef<AbortController | null>(null);

  const run = useCallback(async (question: string) => {
    if (active.current) return;
    const own = new AbortController();
    active.current = own;
    const id = nextId.current++;
    dispatch({ type: "asked", id, question });
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: own.signal,
      });
      if (response.body) {
        for await (const event of parseSSE(response.body)) {
          dispatch({ type: "received", id, event });
          if (event.type !== "token") break;
        }
      }
    } catch (error) {
      if (!own.signal.aborted) throw error;
    } finally {
      // After a stop, a newer question may already own this.
      if (active.current === own) active.current = null;
    }
  }, []);

  const ask = useCallback(
    (input: string) => {
      const question = input.trim();
      if (question) void run(question);
    },
    [run],
  );

  const status: ChatStatus = turns.at(-1)?.status ?? "idle";
  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
    dispatch({ type: "stopped" });
  }, []);

  return { turns, status, ask, stop };
}
