import type { Dataset } from "@/lib/schemas/dataset";

export const STATUSES = ["on_track", "at_risk", "off_track"] as const;

export type Status = (typeof STATUSES)[number];

/** Narrows an unvalidated value to a known status, so StatusPill can fall back to Unknown. */
export function isStatus(value: unknown): value is Status {
  return STATUSES.some((status) => status === value);
}

/** A status describes a whole market at the latest month, so it means nothing for another month or a product. */
export function statusApplies(
  { meta }: Pick<Dataset, "meta">,
  { period, productId }: { period: string; productId?: string },
): boolean {
  return period === meta.latestPeriod && !productId;
}
