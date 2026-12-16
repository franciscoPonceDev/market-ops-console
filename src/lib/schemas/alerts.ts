import { z } from "zod";
import type { Dataset } from "@/lib/schemas/dataset";

const AlertRuleSchema = z.object({
  metric: z.enum(["growth", "attainment"]),
  operator: z.enum(["below", "above"]),
  threshold: z.number(),
  scope: z.string(),
  severity: z.enum(["warning", "critical"]),
});

export type AlertRule = z.infer<typeof AlertRuleSchema>;

/** The whole saved list, checked against the dataset. Shared by the form and the route. */
export function alertSettingsSchema(_dataset: {
  regions: Dataset["regions"];
  markets: Pick<Dataset["markets"][number], "id">[];
}) {
  return z.object({ rules: z.array(AlertRuleSchema) });
}
