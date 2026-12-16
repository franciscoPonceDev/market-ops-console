import { describe, expect, it } from "vitest";
import { alertSettingsSchema, type AlertRule } from "./alerts";

const schema = alertSettingsSchema({
  regions: [{ id: "eu", name: "Europe" }],
  markets: [{ id: "de" }],
});

const rule: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: 95,
  scope: "all",
  severity: "warning",
};

const parse = (...rules: unknown[]) => schema.safeParse({ rules });

/** Where each problem is reported, as "1.threshold". */
const paths = (result: ReturnType<typeof parse>) =>
  result.error?.issues.map((issue) => issue.path.slice(1).join(".")) ?? [];

describe("alert rules schema", () => {
  it("accepts a valid rule and an empty list", () => {
    expect(parse(rule).data).toEqual({ rules: [rule] });
    expect(parse().data).toEqual({ rules: [] });
  });
});

describe("alert rule threshold", () => {
  it("asks for a number when the field is empty", () => {
    const result = parse(rule, {
      ...rule,
      severity: "critical",
      threshold: NaN,
    });
    expect(paths(result)).toEqual(["1.threshold"]);
    expect(result.error?.issues[0]?.message).toBe("Enter a number.");
  });

  it("takes at most one decimal", () => {
    expect(parse({ ...rule, threshold: 94.5 }).success).toBe(true);
    expect(paths(parse({ ...rule, threshold: 94.55 }))).toEqual([
      "0.threshold",
    ]);
  });
});

describe("alert rule range", () => {
  it.each([
    ["growth", -100, 100],
    ["attainment", 0, 200],
  ] as const)("limits %s to %d to %d, bounds included", (metric, min, max) => {
    for (const threshold of [min, max])
      expect(parse({ ...rule, metric, threshold }).success).toBe(true);
    for (const threshold of [min - 0.1, max + 0.1]) {
      const result = parse({ ...rule, metric, threshold });
      expect(paths(result)).toContain("0.threshold");
    }
  });

  it("names the range in the message", () => {
    const result = parse({ ...rule, metric: "growth", threshold: 101 });
    expect(result.error?.issues[0]?.message).toBe(
      "Use a value from -100 to 100.",
    );
  });
});

describe("alert rule scope", () => {
  it("accepts the dataset's regions and markets", () => {
    for (const scope of ["all", "region:eu", "market:de"])
      expect(parse({ ...rule, scope }).success).toBe(true);
  });

  it.each(["region:xx", "market:eu", "de", ""])("rejects %j", (scope) => {
    expect(paths(parse({ ...rule, scope }))).toEqual(["0.scope"]);
  });
});

describe("duplicate alert rules", () => {
  it("rejects a repeat on the later row", () => {
    const result = parse(rule, { ...rule, scope: "market:de" }, rule);
    expect(paths(result)).toEqual(["2.scope"]);
    expect(result.error?.issues[0]?.message).toBe("Same as rule 1.");
  });

  it("allows the same rule at another severity", () => {
    expect(parse(rule, { ...rule, severity: "critical" }).success).toBe(true);
  });

  it("treats a different threshold as a repeat", () => {
    expect(paths(parse(rule, { ...rule, threshold: 90 }))).toEqual(["1.scope"]);
  });

  it("is still found while another row is invalid", () => {
    const result = parse(
      { ...rule, threshold: NaN, scope: "market:de" },
      rule,
      rule,
    );
    expect(paths(result)).toEqual(["0.threshold", "2.scope"]);
  });
});

describe("alert rule count", () => {
  const distinct = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      ...rule,
      metric: index % 2 ? "growth" : "attainment",
      operator: index % 4 < 2 ? "below" : "above",
      severity: index % 8 < 4 ? "warning" : "critical",
      scope: ["all", "region:eu", "market:de"][Math.floor(index / 8)],
    }));

  it("takes 20 rules and no more", () => {
    expect(parse(...distinct(20)).success).toBe(true);
    const result = parse(...distinct(21));
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "Keep to 20 rules.",
    ]);
  });
});
