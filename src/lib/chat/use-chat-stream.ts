import { useCallback, useEffect, useReducer, useRef } from "react";
import { anySignal } from "@/lib/any-signal";
import { reportError } from "@/lib/report-error";
import type { ChatEvent, DoneEvent, ViewContext } from "@/lib/schemas/chat";
import { parseSSE } from "./parse-sse";

/** One question and its answer so far. Text that arrived is kept until a retry. */
export type Turn = {
  id: number;
  question: string;
  /** The view it was asked from, so a retry asks the same thing. */
  context: ViewContext | undefined;
  text: string;
} & (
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
  | {
      type: "asked";
      id: number;
      question: string;
      context: ViewContext | undefined;
      replacesLast: boolean;
    }
  | { type: "received"; id: number; event: ChatEvent }
  | { type: "stopped" }
  | { type: "replaced"; turns: Turn[] };

const UNREACHABLE = "The assistant couldn't be reached. Please try again.";
const FAILED = "The assistant ran into a problem. Please try again.";
const NO_ANSWER = "No answer arrived. Please try again.";
const CUT_SHORT = "The answer was cut short. Please try again.";
const STALLED = "The assistant stopped responding. Please try again.";

/** How long the server may stay silent, before the first event and between events. */
export const IDLE_MS = 20_000;

export const isInProgress = ({ status }: Turn) =>
  status === "connecting" || status === "streaming";

function receive(
  { id, question, context, text }: Turn,
  event: ChatEvent,
): Turn {
  const base = { id, question, context, text };
  switch (event.type) {
    case "token":
      return { ...base, text: text + event.value, status: "streaming" };
    case "done": {
      const { kind, citations, confidence } = event;
      if (kind === "error")
        return { ...base, status: "error", message: CUT_SHORT };
      // An abstain has its own notice, so it can do without text.
      if (kind !== "abstain" && !text.trim())
        return { ...base, status: "error", message: NO_ANSWER };
      return { ...base, status: "done", kind, citations, confidence };
    }
    case "error":
      return { ...base, status: "error", message: event.message };
  }
}

function reducer(turns: Turn[], action: Action): Turn[] {
  switch (action.type) {
    case "asked": {
      const { id, question, context, replacesLast } = action;
      const kept = replacesLast ? turns.slice(0, -1) : turns;
      return [
        ...kept,
        { id, question, context, text: "", status: "connecting" },
      ];
    }
    case "received":
      return turns.map((turn) =>
        turn.id === action.id && isInProgress(turn)
          ? receive(turn, action.event)
          : turn,
      );
    case "replaced":
      return action.turns;
    case "stopped":
      return turns.map((turn) =>
        isInProgress(turn) ? { ...turn, status: "aborted" } : turn,
      );
  }
}

/** Streams the answer's events. Always ends with a `done` or an `error`. */
async function* answerTo(
  question: string,
  context: ViewContext | undefined,
  signal: AbortSignal,
  idleMs: number,
): AsyncGenerator<ChatEvent> {
  let message = UNREACHABLE;
  // Silence for `idleMs` aborts the request. Every event restarts the clock.
  const idle = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const restart = () => {
    clearTimeout(timer);
    timer = setTimeout(() => idle.abort(), idleMs);
  };
  restart();
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, context }),
      signal: anySignal([signal, idle.signal]),
    });
    message = FAILED;
    // What is reported never holds the question.
    if (!response.ok || !response.body) {
      reportError(
        "Chat answer rejected",
        new Error(response.ok ? "No body" : `HTTP ${response.status}`),
      );
    } else {
      message = CUT_SHORT;
      restart();
      for await (const event of parseSSE(response.body)) {
        restart();
        yield event;
        if (event.type !== "token") return;
      }
      reportError(
        "Chat answer cut short",
        new Error("The stream ended before the final event"),
      );
    }
  } catch (error) {
    // Network failure, malformed event, silence or an abort. All end in the event below,
    // which a stopped turn ignores.
    if (idle.signal.aborted) {
      message = STALLED;
      reportError(
        "Chat answer stalled",
        new Error(`No event for ${idleMs} ms`),
      );
    } else if (!signal.aborted) reportError("Chat answer failed", error);
  } finally {
    clearTimeout(timer);
  }
  yield { type: "error", message };
}

/** The conversation and its one answer in progress. */
export function useChatStream({ idleMs = IDLE_MS }: { idleMs?: number } = {}) {
  const [turns, dispatch] = useReducer(reducer, []);
  const nextId = useRef(0);
  // Set while an answer is in progress. A ref, so two quick asks can't both start.
  const active = useRef<AbortController | null>(null);

  const run = async (
    question: string,
    context: ViewContext | undefined,
    replacesLast = false,
  ) => {
    if (active.current) return;
    const own = new AbortController();
    active.current = own;
    const id = nextId.current++;
    dispatch({ type: "asked", id, question, context, replacesLast });
    for await (const event of answerTo(question, context, own.signal, idleMs)) {
      // After a stop, a newer question may already own this.
      if (event.type !== "token" && active.current === own)
        active.current = null;
      dispatch({ type: "received", id, event });
    }
  };

  const ask = (input: string, context?: ViewContext) => {
    const question = input.trim();
    if (question) void run(question, context);
  };

  // Stable, because the effect below would stop the answer each time it changed.
  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
    dispatch({ type: "stopped" });
  }, []);

  /** Shows another conversation, or none. A running answer is stopped first, so it can't write into it. */
  const replace = (next: Turn[]) => {
    active.current?.abort();
    active.current = null;
    nextId.current = Math.max(
      nextId.current,
      ...next.map((turn) => turn.id + 1),
    );
    dispatch({ type: "replaced", turns: next });
  };

  const last = turns.at(-1);
  const retry = () => {
    if (last?.status === "error") void run(last.question, last.context, true);
  };

  // On unmount, and when Next hides the page but keeps its state.
  useEffect(() => stop, [stop]);

  const status: ChatStatus = last?.status ?? "idle";
  const busy = last !== undefined && isInProgress(last);
  return { turns, status, busy, ask, stop, retry, replace };
}
