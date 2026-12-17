import "@/lib/zod-without-eval";
import { z } from "zod";
import { roundPoints } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";

export const MAX_RULES = 20;

const RANGES = {
  growth: [-100, 100],
  attainment: [0, 200],
} as const;

const AlertRuleFields = z.object({
  metric: z.enum(["growth", "attainment"]),
  operator: z.enum(["below", "above"]),
  threshold: z
    .number({ error: "Enter a number." })
    .refine((value) => roundPoints(value) === value, "Use at most 1 decimal."),
  scope: z.string(),
  severity: z.enum(["warning", "critical"]),
});

export type AlertRule = z.infer<typeof AlertRuleFields>;
export type Severity = AlertRule["severity"];

/** The whole saved list, checked against the dataset. Shared by the form and the route. */
export function alertSettingsSchema(dataset: {
  regions: Dataset["regions"];
  markets: Pick<Dataset["markets"][number], "id">[];
}) {
  const scopes = new Set([
    "all",
    ...dataset.regions.map(({ id }) => `region:${id}`),
    ...dataset.markets.map(({ id }) => `market:${id}`),
  ]);
  const Rule = AlertRuleFields.superRefine(
    ({ metric, threshold, scope }, ctx) => {
      const fail = (path: keyof AlertRule, message: string) =>
        ctx.addIssue({ code: "custom", path: [path], message });
      const [min, max] = RANGES[metric];
      if (threshold < min || threshold > max)
        fail("threshold", `Use a value from ${min} to ${max}.`);
      if (!scopes.has(scope)) fail("scope", "Choose a market or region.");
    },
  );
  const Rules = z
    .array(Rule)
    .max(MAX_RULES, `Keep to ${MAX_RULES} rules.`)
    .superRefine(
      (rules, ctx) => {
        const seen = new Map<string, number>();
        rules.forEach((rule, index) => {
          const key = [
            rule?.metric,
            rule?.operator,
            rule?.scope,
            rule?.severity,
          ].join(" ");
          const first = seen.get(key);
          if (first === undefined) seen.set(key, index);
          else
            ctx.addIssue({
              code: "custom",
              path: [index, "scope"],
              message: `Same as rule ${first + 1}.`,
            });
        });
      },
      // Without this, one empty threshold would hide every duplicate until it was fixed.
      { when: ({ value }) => Array.isArray(value) },
    );
  return z.object({ rules: Rules });
}
