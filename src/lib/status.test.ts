import { describe, expect, it } from "vitest";
import { isStatus } from "./status";

describe("isStatus", () => {
  it("accepts the three known values", () => {
    for (const value of ["on_track", "at_risk", "off_track"]) {
      expect(isStatus(value)).toBe(true);
    }
  });

  it("rejects anything else", () => {
    for (const value of [
      "",
      "ON_TRACK",
      "on-track",
      "unknown",
      null,
      undefined,
      1,
      {},
    ]) {
      expect(isStatus(value)).toBe(false);
    }
  });
});
