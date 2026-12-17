import { describe, expect, it } from "vitest";
import { isDemoSuggestion, SUGGESTIONS } from "./suggestions";

describe("isDemoSuggestion", () => {
  it("is true only for the suggestion that forces an error, which stays last", () => {
    expect(SUGGESTIONS.filter(isDemoSuggestion)).toEqual([
      "Force error (demo)",
    ]);
    expect(isDemoSuggestion(SUGGESTIONS[SUGGESTIONS.length - 1] ?? "")).toBe(
      true,
    );
  });

  it("keeps the questions as they are", () => {
    expect(SUGGESTIONS).toHaveLength(6);
    expect(SUGGESTIONS[0]).toBe(
      "Which markets are at risk this quarter, and why?",
    );
  });
});
