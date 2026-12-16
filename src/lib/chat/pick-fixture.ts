import fixtures from "@/data/fixtures.json";
import { FixturesSchema, type Fixture } from "@/lib/schemas/chat";

const { default: fallback, fixtures: list } = FixturesSchema.parse(fixtures);

/** First fixture with a keyword in the question, in file order, else the default. */
export function pickFixture(question: string): Fixture {
  const q = question.toLowerCase();
  const hit = list.find((f) => f.keywords.some((k) => q.includes(k)));
  return hit ?? fallback;
}
