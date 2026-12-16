import fixtures from "@/data/fixtures.json";
import {
  FixturesSchema,
  type ChatEvent,
  type Fixture,
  type ViewContext,
} from "@/lib/schemas/chat";

const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

/** The question points at what's on screen. Whole words, so not "where" or "here's". */
const POINTS_AT_VIEW = /\bhere\b(?!['’])|\bthis (market|view|country)\b/i;

/** A fixture wholly about the market in view, citing nothing after its month. None is about a single product. */
function aboutView({
  marketId,
  productId,
  period,
}: ViewContext): Fixture | undefined {
  if (!marketId || productId) return undefined;
  return list.find(
    ({ answer: { citations } }) =>
      citations.length > 0 &&
      citations.every(
        (c) => c.marketId === marketId && (!c.period || c.period <= period),
      ),
  );
}

/** The answer cites places, but not this market. */
const isAboutOthers = (
  { answer: { citations } }: Fixture,
  marketId: string | undefined,
) =>
  marketId !== undefined &&
  citations.length > 0 &&
  citations.every((c) => c.marketId !== marketId);

/**
 * First fixture with a keyword in the question, in file order, else the default.
 * A question that says "here" is answered from the view when no keyword matches,
 * and never with an answer about other markets only.
 */
export function pickFixture(question: string, context?: ViewContext): Fixture {
  const q = question.toLowerCase();
  const hit = list.find((f) => f.keywords.some((k) => q.includes(k)));
  if (!context || !POINTS_AT_VIEW.test(question)) return hit ?? fallback;
  if (!hit) return aboutView(context) ?? fallback;
  return isAboutOthers(hit, context.marketId) ? fallback : hit;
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
