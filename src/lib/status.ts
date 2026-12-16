export const STATUSES = ["on_track", "at_risk", "off_track"] as const;

export type Status = (typeof STATUSES)[number];

/** Narrows an unvalidated value to a known status, so StatusPill can fall back to Unknown. */
export function isStatus(value: unknown): value is Status {
  return STATUSES.some((status) => status === value);
}
