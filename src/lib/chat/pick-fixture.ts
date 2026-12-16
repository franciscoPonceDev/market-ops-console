import fixtures from "@/data/fixtures.json";
import {
  FixturesSchema,
  type ChatEvent,
  type Fixture,
} from "@/lib/schemas/chat";

const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

/** First fixture with a keyword in the question, in file order, else the default. */
export function pickFixture(question: string): Fixture {
  const q = question.toLowerCase();
  const hit = list.find((f) => f.keywords.some((k) => q.includes(k)));
  return hit ?? fallback;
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
