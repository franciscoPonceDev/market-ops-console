import { roundPoints } from "@/lib/format";
import { KPI_LABELS } from "@/lib/kpi-scale";
import type { AlertRule, Severity } from "@/lib/schemas/alerts";
import type { Dataset, Market } from "@/lib/schemas/dataset";
import { totals } from "@/lib/selectors";

export type Breach = { rule: AlertRule; value: number };

/** The worst severity of each breaching market, by market id. */
export type AlertFlags = Readonly<Partial<Record<string, Severity>>>;

export const RULE_METRIC_LABELS: Record<AlertRule["metric"], string> = {
  attainment: KPI_LABELS.attainment,
  growth: "Growth",
};

const covers = (scope: string, { id, regionId }: Market) =>
  scope === "all" || scope === `region:${regionId}` || scope === `market:${id}`;

const criticalFirst = (a: Breach, b: Breach) =>
  Number(b.rule.severity === "critical") -
  Number(a.rule.severity === "critical");

/** The markets breaching any rule, judged on the view's month and product, on figures rounded as shown. */
export function breaches(
  dataset: Dataset,
  rules: AlertRule[],
  { period, productId }: { period: string; productId?: string },
): Map<string, Breach[]> {
  const found = new Map<string, Breach[]>();
  for (const market of dataset.markets) {
    const at = totals(dataset, { marketId: market.id, productId }, period);
    const own = rules.flatMap((rule) => {
      const raw = rule.metric === "growth" ? at?.yoyPct : at?.attainmentPct;
      if (!covers(rule.scope, market) || raw == null) return [];
      const value = roundPoints(raw);
      const hit =
        rule.operator === "below"
          ? value < rule.threshold
          : value > rule.threshold;
      return hit ? [{ rule, value }] : [];
    });
    if (own.length) found.set(market.id, own.sort(criticalFirst));
  }
  return found;
}
