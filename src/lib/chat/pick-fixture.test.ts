import { describe, expect, it } from "vitest";
import { pickFixture } from "./pick-fixture";
import { SUGGESTIONS } from "./suggestions";

describe("suggested questions", () => {
  it("each reach their intended fixture", () => {
    expect(SUGGESTIONS.map((q) => [q, pickFixture(q).id])).toEqual([
      ["Which markets are at risk this quarter, and why?", "at-risk"],
      ["Why did Germany's revenue dip in March 2026?", "germany-dip"],
      [
        "Compare APAC and Europe on growth and forecast attainment",
        "apac-vs-europe",
      ],
      ["What's driving the portfolio's forecast miss?", "forecast-miss"],
      ["Will sales grow next year?", "next-year"],
      ["Force error (demo)", "error"],
    ]);
  });
});

describe("pickFixture", () => {
  it("falls back to the default for anything else", () => {
    expect(pickFixture("What's the weather?").id).toBe("default");
  });
});

describe("pickFixture with the view context", () => {
  const germany = { marketId: "de", period: "2026-05" };
  const pick = (question: string, context = germany) =>
    pickFixture(question, context).id;

  it("lets the question's keywords win", () => {
    expect(pick("Which markets are at risk here?")).toBe("at-risk");
  });

  it.each([
    "Why is it down here?",
    "What happened in this market?",
    "Explain THIS VIEW",
  ])("answers %s about the selected market", (question) => {
    expect(pick(question)).toBe("germany-dip");
  });

  it.each(["Where is revenue growing?", "Is there a problem?"])(
    "doesn't read 'here' inside another word: %s",
    (question) => {
      expect(pick(question)).toBe("default");
    },
  );

  it.each([
    ["another market", { marketId: "fr", period: "2026-05" }],
    ["no market", { regionId: "eu", period: "2026-05" }],
  ])("falls back to the default for %s", (_name, context) => {
    expect(pickFixture("Why is it down here?", context).id).toBe("default");
  });

  it("never answers about months after the one in view", () => {
    const context = { marketId: "de", period: "2026-02" };
    expect(pickFixture("Why is it down here?", context).id).toBe("default");
  });

  it.each(["Here's a question: is it sunny?", "Here’s one: is it sunny?"])(
    "doesn't read an opening 'here's' as the view: %s",
    (question) => {
      expect(pick(question)).toBe("default");
    },
  );

  it("falls back to the default when a product is in view", () => {
    const context = { ...germany, productId: "nuvora" };
    expect(pickFixture("Why is it down here?", context).id).toBe("default");
  });

  describe("when a keyword matches too", () => {
    const canada = { marketId: "ca", period: "2026-05" };

    it.each(["Is this market at risk?", "Give me an overview of this market"])(
      "doesn't answer about other markets only: %s",
      (question) => {
        expect(pick(question, canada)).toBe("default");
      },
    );

    it("keeps the keyword's answer when the question doesn't point at the view", () => {
      expect(pick("Which markets are at risk?", canada)).toBe("at-risk");
    });

    it.each([
      ["Will sales grow here next year?", "next-year"],
      ["Force error here", "error"],
    ])("keeps an answer that cites nothing: %s", (question, id) => {
      expect(pick(question, canada)).toBe(id);
    });
  });
});
