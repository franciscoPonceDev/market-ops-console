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
