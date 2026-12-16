import type { Turn } from "@/lib/chat/use-chat-stream";

const sources = (count: number) =>
  count === 0
    ? "No sources."
    : `${count} ${count === 1 ? "source" : "sources"}.`;

/** What a screen reader hears about the latest turn. Never the answer text. */
export function announcement(turn: Turn | undefined): string {
  switch (turn?.status) {
    case undefined:
      return "";
    case "connecting":
    case "streaming":
      return "Working on it…";
    case "aborted":
      return "Stopped.";
    case "error":
      return `Couldn't get an answer. ${turn.message}`;
    case "done":
      return turn.kind === "abstain"
        ? "Can't answer from this data."
        : `Answer ready. ${CONFIDENCE[turn.confidence]} confidence. ${sources(turn.citations.length)}`;
  }
}

const CONFIDENCE = { high: "High", medium: "Medium", low: "Low" } as const;
