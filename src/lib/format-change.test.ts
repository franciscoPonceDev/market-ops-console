import { describe, expect, it } from "vitest";
import { formatChange } from "./format";

describe("formatChange", () => {
  it("signs a change", () => {
    expect(formatChange(1.1)).toBe("+1.1%");
    expect(formatChange(-27.2)).toBe("\u221227.2%");
  });

  it("shows a dash where it can't be computed", () => {
    expect(formatChange(null)).toBe("–");
  });
});
