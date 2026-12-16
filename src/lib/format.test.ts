import { describe, expect, it } from "vitest";
import { formatPeriod, formatRevenue, formatSignedPercent } from "./format";

describe("formatRevenue", () => {
  it("shows fixed millions with two decimals", () => {
    expect(formatRevenue(1676586)).toBe("$1.68M");
    expect(formatRevenue(764563)).toBe("$0.76M");
  });
});

describe("formatSignedPercent", () => {
  it("signs gains with + and losses with a true minus", () => {
    expect(formatSignedPercent(10)).toBe("+10.0%");
    expect(formatSignedPercent(-9.7)).toBe("\u22129.7%");
  });

  it("leaves zero unsigned, including values that round to zero", () => {
    expect(formatSignedPercent(0)).toBe("0.0%");
    expect(formatSignedPercent(-0.04)).toBe("0.0%");
    expect(formatSignedPercent(0.04)).toBe("0.0%");
  });
});

describe("formatPeriod", () => {
  it("turns 2026-05 into May 2026", () => {
    expect(formatPeriod("2026-05")).toBe("May 2026");
  });

  it("gives the same answer in any timezone", () => {
    const original = process.env["TZ"];
    try {
      for (const tz of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"]) {
        process.env["TZ"] = tz;
        expect(formatPeriod("2026-01")).toBe("Jan 2026");
        expect(formatPeriod("2026-12")).toBe("Dec 2026");
      }
    } finally {
      if (original === undefined) delete process.env["TZ"];
      else process.env["TZ"] = original;
    }
  });

  it("returns malformed input unchanged", () => {
    expect(formatPeriod("May")).toBe("May");
    expect(formatPeriod("2026-13")).toBe("2026-13");
    expect(formatPeriod("")).toBe("");
  });
});
