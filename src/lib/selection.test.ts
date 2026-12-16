import { describe, expect, it } from "vitest";
import { selectionHref } from "./selection";

describe("selectionHref", () => {
  it.each([
    [{ marketId: "de", period: "2026-03" }, "?market=de&period=2026-03"],
    [{ regionId: "eu", period: "2026-05" }, "?region=eu&period=2026-05"],
    [
      { marketId: "de", productId: "veltrix", period: "2026-03" },
      "?market=de&product=veltrix&period=2026-03",
    ],
  ])("writes %o", (selection, href) => {
    expect(selectionHref(selection)).toBe(href);
  });

  it("drops compare, so a new selection starts from its own defaults", () => {
    expect(
      selectionHref(
        { marketId: "de", period: "2026-03" },
        "?compare=us,ca&mode=analyst",
      ),
    ).toBe("?mode=analyst&market=de&period=2026-03");
  });

  it("replaces the old selection and keeps unrelated params", () => {
    expect(
      selectionHref(
        { marketId: "de", period: "2026-03" },
        "?mode=analyst&region=eu&product=veltrix&period=2026-05",
      ),
    ).toBe("?mode=analyst&market=de&period=2026-03");
  });
});
