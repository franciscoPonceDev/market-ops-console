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

  it.each([
    ["?market=de&period=2026-05&compare=de,jp", { marketId: "de" }],
    // The period picker keeps a comparison too, and a region beside its market is redundant.
    ["?market=de&compare=de,jp", { marketId: "de" }],
    ["?region=eu&market=de&compare=de,jp", { marketId: "de" }],
    [
      "?region=eu&product=veltrix&compare=de,jp",
      { regionId: "eu", productId: "veltrix" },
    ],
    ["?compare=de,jp", {}],
  ])("keeps compare when %s links to its own place", (search, node) => {
    const href = selectionHref({ ...node, period: "2026-03" }, search);
    expect(new URLSearchParams(href).get("compare")).toBe("de,jp");
  });

  it.each([
    ["?market=de&compare=de,jp", { marketId: "de", productId: "veltrix" }],
    ["?region=eu&compare=de,jp", {}],
    ["?region=eu&compare=de,jp", { marketId: "de" }],
  ])("drops compare when %s links elsewhere (%o)", (search, node) => {
    const href = selectionHref({ ...node, period: "2026-03" }, search);
    expect(new URLSearchParams(href).has("compare")).toBe(false);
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
