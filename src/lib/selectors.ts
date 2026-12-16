import type { Dataset, SeriesRow } from "@/lib/schemas/dataset";

export function slicePeriods<T extends { period: string }>(
  items: T[],
  from?: string,
  to?: string,
): T[] {
  return items.filter(
    ({ period }) => (!from || period >= from) && (!to || period <= to),
  );
}
