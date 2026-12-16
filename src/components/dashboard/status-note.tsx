import { formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import { statusApplies } from "@/lib/status";

/** Says why there is no status, when there isn't one to show. */
export function StatusNote({
  dataset,
  period,
  productId,
}: {
  dataset: Dataset;
  period: string;
  productId?: string;
}) {
  if (statusApplies(dataset, { period, productId })) return null;
  return (
    <p className="text-body text-muted">
      Status is only available for whole markets in{" "}
      {formatPeriod(dataset.meta.latestPeriod)}.
    </p>
  );
}
