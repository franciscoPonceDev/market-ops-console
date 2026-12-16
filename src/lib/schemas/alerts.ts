import { z } from "zod";
import { roundPoints } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";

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

/** The whole saved list, checked against the dataset. Shared by the form and the route. */
export function alertSettingsSchema(dataset: {
  regions: Pick<Dataset["regions"][number], "id">[];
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
  return z.object({ rules: z.array(Rule) });
}
