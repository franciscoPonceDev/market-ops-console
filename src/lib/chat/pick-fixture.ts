import fixtures from "@/data/fixtures.json";
import {
  FixturesSchema,
  type ChatEvent,
  type Fixture,
  type ViewContext,
} from "@/lib/schemas/chat";

const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

/** The question points at what's on screen. Whole words, so not "where". */
const POINTS_AT_VIEW = /\bhere\b|\bthis (market|view|country)\b/i;

/** A fixture wholly about the market in view, with nothing dated after its month. */
function aboutView({ marketId, period }: ViewContext): Fixture | undefined {
  if (!marketId) return undefined;
  return list.find(
    ({ answer: { citations } }) =>
      citations.length > 0 &&
      citations.every(
        (c) => c.marketId === marketId && (!c.period || c.period <= period),
      ),
  );
}

/**
 * First fixture with a keyword in the question, in file order. A question that
 * only says "here" is answered from the view. Else the default.
 */
export function pickFixture(question: string, context?: ViewContext): Fixture {
  const q = question.toLowerCase();
  const hit = list.find((f) => f.keywords.some((k) => q.includes(k)));
  if (hit) return hit;
  const inView =
    context && POINTS_AT_VIEW.test(question) ? aboutView(context) : undefined;
  return inView ?? fallback;
}

/** The events that stream a fixture: a token per word then done, or one error. */
export function fixtureEvents(fixture: Fixture): ChatEvent[] {
  const { kind, answer } = fixture;
  if (kind === "error") return [{ type: "error", message: fixture.error }];
  const { text, citations, confidence } = answer;
  return [
    ...(text.match(/\S+\s*/g) ?? []).map((value): ChatEvent => ({
      type: "token",
      value,
    })),
    { type: "done", kind, citations, confidence },
  ];
}

export const sseFrame = (event: ChatEvent) =>
  `data: ${JSON.stringify(event)}\n\n`;
