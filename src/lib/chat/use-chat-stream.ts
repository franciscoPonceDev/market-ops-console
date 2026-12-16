import { useCallback, useEffect, useReducer, useRef } from "react";
import type { ChatEvent, DoneEvent } from "@/lib/schemas/chat";
import { parseSSE } from "./parse-sse";

/** One question and its answer so far. Text that arrived is kept until a retry. */
export type Turn = { id: number; question: string; text: string } & (
  | { status: "connecting" | "streaming" | "aborted" }
  | ({
      status: "done";
      // A final event of kind error becomes a failed turn instead.
      kind: Exclude<DoneEvent["kind"], "error">;
    } & Pick<DoneEvent, "citations" | "confidence">)
  | { status: "error"; message: string }
);

export type ChatStatus = "idle" | Turn["status"];

type Action =
  | { type: "asked"; id: number; question: string; replacesLast: boolean }
  | { type: "received"; id: number; event: ChatEvent }
  | { type: "stopped" };

const UNREACHABLE = "The assistant couldn't be reached. Please try again.";
const CUT_SHORT = "The answer was cut short. Please try again.";

const isInProgress = ({ status }: Turn) =>
  status === "connecting" || status === "streaming";

function receive({ id, question, text }: Turn, event: ChatEvent): Turn {
  const base = { id, question, text };
  switch (event.type) {
    case "token":
      return { ...base, text: text + event.value, status: "streaming" };
    case "done": {
      const { kind, citations, confidence } = event;
      return kind === "error"
        ? { ...base, status: "error", message: CUT_SHORT }
        : { ...base, status: "done", kind, citations, confidence };
    }
    case "error":
      return { ...base, status: "error", message: event.message };
  }
}

function reducer(turns: Turn[], action: Action): Turn[] {
  switch (action.type) {
    case "asked": {
      const { id, question, replacesLast } = action;
      const kept = replacesLast ? turns.slice(0, -1) : turns;
      return [...kept, { id, question, text: "", status: "connecting" }];
    }
    case "received":
      return turns.map((turn) =>
        turn.id === action.id && isInProgress(turn)
          ? receive(turn, action.event)
          : turn,
      );
    case "stopped":
      return turns.map((turn) =>
        isInProgress(turn) ? { ...turn, status: "aborted" } : turn,
      );
  }
}

/** Streams the answer's events. Always ends with a `done` or an `error`. */
async function* answerTo(
  question: string,
  signal: AbortSignal,
): AsyncGenerator<ChatEvent> {
  let message = UNREACHABLE;
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal,
    });
    if (response.ok && response.body) {
      message = CUT_SHORT;
      for await (const event of parseSSE(response.body)) {
        yield event;
        if (event.type !== "token") return;
      }
    }
  } catch (error) {
    // Network failure, malformed event or an abort. All end in the event below,
    // which a stopped turn ignores.
    if (!signal.aborted) console.error("Chat answer failed", error);
  }
  yield { type: "error", message };
}

/** The conversation and its one answer in progress. */
export function useChatStream() {
  const [turns, dispatch] = useReducer(reducer, []);
  const nextId = useRef(0);
  // Set while an answer is in progress. A ref, so two quick asks can't both start.
  const active = useRef<AbortController | null>(null);

  const run = useCallback(async (question: string, replacesLast = false) => {
    if (active.current) return;
    const own = new AbortController();
    active.current = own;
    const id = nextId.current++;
    dispatch({ type: "asked", id, question, replacesLast });
    for await (const event of answerTo(question, own.signal)) {
      // After a stop, a newer question may already own this.
      if (event.type !== "token" && active.current === own)
        active.current = null;
      dispatch({ type: "received", id, event });
    }
  }, []);

  const ask = useCallback(
    (input: string) => {
      const question = input.trim();
      if (question) void run(question);
    },
    [run],
  );

  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
    dispatch({ type: "stopped" });
  }, []);

  const last = turns.at(-1);
  const failedQuestion = last?.status === "error" ? last.question : null;
  const retry = useCallback(() => {
    if (failedQuestion !== null) void run(failedQuestion, true);
  }, [run, failedQuestion]);

  // On unmount, and when Next hides the page but keeps its state.
  useEffect(() => stop, [stop]);

  const status: ChatStatus = last?.status ?? "idle";
  return { turns, status, ask, stop, retry };
}
