import type { Dataset } from "@/lib/schemas/dataset";
import type { LiveUpdate } from "@/lib/schemas/live";

/** A copy of the dataset with the update's figures in the latest month. The input is never changed. */
export function overlayLive(dataset: Dataset, update: LiveUpdate): Dataset {
  const figures = new Map(
    update.rows.map((row) => [`${row.marketId} ${row.productId}`, row]),
  );
  return {
    ...dataset,
    series: dataset.series.map((row) => {
      const live =
        row.period === update.period
          ? figures.get(`${row.marketId} ${row.productId}`)
          : undefined;
      return live ? { ...row, actual: live.actual, units: live.units } : row;
    }),
  };
}
