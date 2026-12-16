import { describe, expect, it } from "vitest";
import {
  formatCompact,
  formatCurrency,
  formatPercent,
  formatPeriod,
  formatRevenue,
  formatSignedPercent,
} from "./format";

// Expected strings are Intl output with ASCII "-" swapped for U+2212 (\u2212).
// Intl puts U+00A0 (\u00a0) before "$" and "%" in de-DE and U+5E74 etc. in ja-JP.

type NumberRow = [input: number, locale: string, expected: string];

describe("formatRevenue", () => {
  it.each<NumberRow>([
    [764563, "en-US", "$0.76M"],
    [764563, "de-DE", "764.563,00\u00a0$"],
    [764563, "ja-JP", "$76.46\u4e07"],
    [-764563, "en-US", "\u2212$0.76M"],
    [-764563, "de-DE", "\u2212764.563,00\u00a0$"],
    [-764563, "ja-JP", "\u2212$76.46\u4e07"],
    [0, "en-US", "$0.00M"],
    [0, "de-DE", "0,00\u00a0$"],
    [0, "ja-JP", "$0.00"],
    [-1000, "en-US", "$0.00M"],
    [-1000, "de-DE", "\u22121000,00\u00a0$"],
    [-1000, "ja-JP", "\u2212$1000.00"],
    [1676586, "en-US", "$1.68M"],
    [1676586, "de-DE", "1,68\u00a0Mio.\u00a0$"],
    [1676586, "ja-JP", "$167.66\u4e07"],
    [1234567890000, "en-US", "$1234567.89M"],
    [1234567890000, "de-DE", "1,23\u00a0Bio.\u00a0$"],
    [1234567890000, "ja-JP", "$1.23\u5146"],
    [-1234567890000, "en-US", "\u2212$1234567.89M"],
    [-1234567890000, "de-DE", "\u22121,23\u00a0Bio.\u00a0$"],
    [-1234567890000, "ja-JP", "\u2212$1.23\u5146"],
  ])("formatRevenue(%s, %s) -> %j", (amount, locale, expected) => {
    expect(formatRevenue(amount, locale)).toBe(expected);
  });
});

describe("formatCurrency", () => {
  it.each<NumberRow>([
    [1234.5, "en-US", "$1,235"],
    [1234.5, "de-DE", "1.235\u00a0$"],
    [1234.5, "ja-JP", "$1,235"],
    [0, "en-US", "$0"],
    [0, "de-DE", "0\u00a0$"],
    [0, "ja-JP", "$0"],
    [-1234.56, "en-US", "\u2212$1,235"],
    [-1234.56, "de-DE", "\u22121.235\u00a0$"],
    [-1234.56, "ja-JP", "\u2212$1,235"],
    [-0.4, "en-US", "$0"],
    [-0.4, "de-DE", "0\u00a0$"],
    [-0.4, "ja-JP", "$0"],
    [1234567890000, "en-US", "$1,234,567,890,000"],
    [1234567890000, "de-DE", "1.234.567.890.000\u00a0$"],
    [1234567890000, "ja-JP", "$1,234,567,890,000"],
    [-1234567890000, "en-US", "\u2212$1,234,567,890,000"],
    [-1234567890000, "de-DE", "\u22121.234.567.890.000\u00a0$"],
    [-1234567890000, "ja-JP", "\u2212$1,234,567,890,000"],
  ])("formatCurrency(%s, %s) -> %j", (amount, locale, expected) => {
    expect(formatCurrency(amount, locale)).toBe(expected);
  });
});

describe("formatCompact", () => {
  it.each<NumberRow>([
    [1234567, "en-US", "1.2M"],
    [1234567, "de-DE", "1,2\u00a0Mio."],
    [1234567, "ja-JP", "123.5\u4e07"],
    [-1234567, "en-US", "\u22121.2M"],
    [-1234567, "de-DE", "\u22121,2\u00a0Mio."],
    [-1234567, "ja-JP", "\u2212123.5\u4e07"],
    [0, "en-US", "0"],
    [0, "de-DE", "0"],
    [0, "ja-JP", "0"],
    [-0.04, "en-US", "0"],
    [-0.04, "de-DE", "0"],
    [-0.04, "ja-JP", "0"],
    [1234567890000, "en-US", "1.2T"],
    [1234567890000, "de-DE", "1,2\u00a0Bio."],
    [1234567890000, "ja-JP", "1.2\u5146"],
    [-1234567890000, "en-US", "\u22121.2T"],
    [-1234567890000, "de-DE", "\u22121,2\u00a0Bio."],
    [-1234567890000, "ja-JP", "\u22121.2\u5146"],
  ])("formatCompact(%s, %s) -> %j", (value, locale, expected) => {
    expect(formatCompact(value, locale)).toBe(expected);
  });
});

describe("formatPercent", () => {
  it.each<NumberRow>([
    [104.5, "en-US", "104.5%"],
    [104.5, "de-DE", "104,5\u00a0%"],
    [104.5, "ja-JP", "104.5%"],
    [-9.7, "en-US", "\u22129.7%"],
    [-9.7, "de-DE", "\u22129,7\u00a0%"],
    [-9.7, "ja-JP", "\u22129.7%"],
    [0, "en-US", "0.0%"],
    [0, "de-DE", "0,0\u00a0%"],
    [0, "ja-JP", "0.0%"],
    [-0, "en-US", "0.0%"],
    [-0, "de-DE", "0,0\u00a0%"],
    [-0, "ja-JP", "0.0%"],
    [-0.04, "en-US", "0.0%"],
    [-0.04, "de-DE", "0,0\u00a0%"],
    [-0.04, "ja-JP", "0.0%"],
    [0.04, "en-US", "0.0%"],
    [0.04, "de-DE", "0,0\u00a0%"],
    [0.04, "ja-JP", "0.0%"],
    [1234567890000, "en-US", "1,234,567,890,000.0%"],
    [1234567890000, "de-DE", "1.234.567.890.000,0\u00a0%"],
    [1234567890000, "ja-JP", "1,234,567,890,000.0%"],
    [-1234567890000, "en-US", "\u22121,234,567,890,000.0%"],
    [-1234567890000, "de-DE", "\u22121.234.567.890.000,0\u00a0%"],
    [-1234567890000, "ja-JP", "\u22121,234,567,890,000.0%"],
  ])("formatPercent(%s, %s) -> %j", (points, locale, expected) => {
    expect(formatPercent(points, locale)).toBe(expected);
  });
});

describe("formatSignedPercent", () => {
  it.each<NumberRow>([
    [10, "en-US", "+10.0%"],
    [10, "de-DE", "+10,0\u00a0%"],
    [10, "ja-JP", "+10.0%"],
    [-9.7, "en-US", "\u22129.7%"],
    [-9.7, "de-DE", "\u22129,7\u00a0%"],
    [-9.7, "ja-JP", "\u22129.7%"],
    [0, "en-US", "0.0%"],
    [0, "de-DE", "0,0\u00a0%"],
    [0, "ja-JP", "0.0%"],
    [-0, "en-US", "0.0%"],
    [-0, "de-DE", "0,0\u00a0%"],
    [-0, "ja-JP", "0.0%"],
    [0.04, "en-US", "0.0%"],
    [0.04, "de-DE", "0,0\u00a0%"],
    [0.04, "ja-JP", "0.0%"],
    [-0.04, "en-US", "0.0%"],
    [-0.04, "de-DE", "0,0\u00a0%"],
    [-0.04, "ja-JP", "0.0%"],
    [1234567890000, "en-US", "+1,234,567,890,000.0%"],
    [1234567890000, "de-DE", "+1.234.567.890.000,0\u00a0%"],
    [1234567890000, "ja-JP", "+1,234,567,890,000.0%"],
    [-1234567890000, "en-US", "\u22121,234,567,890,000.0%"],
    [-1234567890000, "de-DE", "\u22121.234.567.890.000,0\u00a0%"],
    [-1234567890000, "ja-JP", "\u22121,234,567,890,000.0%"],
  ])("formatSignedPercent(%s, %s) -> %j", (points, locale, expected) => {
    expect(formatSignedPercent(points, locale)).toBe(expected);
  });
});

describe("formatPeriod", () => {
  it.each<[period: string, locale: string, expected: string]>([
    ["2026-05", "en-US", "May 2026"],
    ["2026-05", "de-DE", "Mai 2026"],
    ["2026-05", "ja-JP", "2026\u5e745\u6708"],
    ["2026-01", "en-US", "Jan 2026"],
    ["2026-01", "de-DE", "Jan. 2026"],
    ["2026-01", "ja-JP", "2026\u5e741\u6708"],
    ["2026-12", "en-US", "Dec 2026"],
    ["2026-12", "de-DE", "Dez. 2026"],
    ["2026-12", "ja-JP", "2026\u5e7412\u6708"],
  ])("formatPeriod(%j, %s) -> %j", (period, locale, expected) => {
    expect(formatPeriod(period, locale)).toBe(expected);
  });

  it.each<[period: string, locale: string]>([
    ["May", "en-US"],
    ["May", "de-DE"],
    ["May", "ja-JP"],
    ["2026-13", "en-US"],
    ["2026-13", "de-DE"],
    ["2026-13", "ja-JP"],
    ["", "en-US"],
    ["", "de-DE"],
    ["", "ja-JP"],
  ])(
    "formatPeriod(%j, %s) returns malformed input unchanged",
    (period, locale) => {
      expect(formatPeriod(period, locale)).toBe(period);
    },
  );
});

describe("default locale is en-US", () => {
  it.each<[name: string, call: () => string, expected: string]>([
    ["formatRevenue", () => formatRevenue(764563), "$0.76M"],
    ["formatCurrency", () => formatCurrency(1234.5), "$1,235"],
    ["formatCompact", () => formatCompact(1234567), "1.2M"],
    ["formatPercent", () => formatPercent(104.5), "104.5%"],
    ["formatSignedPercent", () => formatSignedPercent(10), "+10.0%"],
    ["formatPeriod", () => formatPeriod("2026-05"), "May 2026"],
  ])("%s without a locale uses en-US", (_name, call, expected) => {
    expect(call()).toBe(expected);
  });
});
