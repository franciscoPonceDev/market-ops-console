import type { Dataset } from "@/lib/schemas/dataset";
import { marketsFor, type Node } from "@/lib/selectors";

export type Anomaly = { period: string; type: string; text: string };

/** The dataset's anomaly notes for the node's markets. They describe whole-market totals, so a product has none. */
export function anomaliesFor(dataset: Dataset, node: Node): Anomaly[] {
  if (node.productId) return [];
  return marketsFor(dataset, node).flatMap((market) =>
    market.kpis.anomalies.map(({ period, type, note }) => ({
      period,
      type,
      text: `${market.name}: ${note}`,
    })),
  );
}

export const anomaliesAt = (anomalies: Anomaly[], period: string) =>
  anomalies.filter((anomaly) => anomaly.period === period);
