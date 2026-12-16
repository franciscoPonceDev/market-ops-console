import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import fixtures from "@/data/fixtures.json";
import type { Turn as TurnData } from "@/lib/chat/use-chat-stream";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { FixturesSchema } from "@/lib/schemas/chat";
import { Turn } from "./turn";

const dataset = DatasetSchema.parse(data);
const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

function answerOf(id: string) {
  const fixture = [fallback, ...list].find((f) => f.id === id);
  if (!fixture) throw new Error(`no fixture ${id}`);
  return fixture.answer;
}

const finished = (
  id: string,
  question: string,
): Extract<TurnData, { status: "done" }> => {
  const { text, citations, confidence } = answerOf(id);
  const kind = [fallback, ...list].find((f) => f.id === id)?.kind;
  if (!kind || kind === "error") throw new Error(`${id} is not an answer`);
  return { id: 0, question, text, status: "done", kind, citations, confidence };
};

const atRisk = finished("at-risk", "Which markets are at risk this quarter?");
const partial = "Three markets stand out as at risk. Germany is the clearest";

const meta = preview.meta({
  title: "Chat/Turn",
  component: Turn,
  args: { dataset },
});

export const Connecting = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Which markets are at risk?",
      text: "",
      status: "connecting",
    },
  },
});

export const Streaming = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Which markets are at risk?",
      text: partial,
      status: "streaming",
    },
  },
});

export const Normal = meta.story({ args: { turn: atRisk } });

export const LowConfidence = meta.story({
  args: {
    turn: finished("forecast-miss", "What's driving the forecast miss?"),
  },
});

export const NoSources = meta.story({
  args: { turn: { ...atRisk, citations: [] } },
});

export const Abstain = meta.story({
  args: { turn: finished("next-year", "Will sales grow next year?") },
});

export const Stopped = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Which markets are at risk?",
      text: partial,
      status: "aborted",
    },
  },
});

export const StoppedBeforeText = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Which markets are at risk?",
      text: "",
      status: "aborted",
    },
  },
});

export const ErrorWithRetry = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Force error (demo)",
      text: "",
      status: "error",
      message: "Simulated upstream failure: the model service timed out.",
    },
    onRetry: () => undefined,
  },
});

export const ErrorWithPartialText = meta.story({
  args: {
    turn: {
      id: 0,
      question: "Which markets are at risk?",
      text: partial,
      status: "error",
      message: "The answer was cut short. Please try again.",
    },
    onRetry: () => undefined,
  },
});

export const UnresolvedCitation = meta.story({
  args: {
    turn: {
      ...atRisk,
      citations: [
        { marketId: "atlantis", label: "Atlantis revenue" },
        ...atRisk.citations.slice(0, 1),
      ],
    },
  },
});

export const LongAnswer = meta.story({
  args: { turn: finished("summary-long", "Give me a full summary") },
});

export const Dark = meta.story({
  args: { turn: atRisk },
  globals: { theme: "dark" },
});
