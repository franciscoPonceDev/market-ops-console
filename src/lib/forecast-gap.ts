import { revenueFormatFor, roundPoints } from "@/lib/format";

/** "$98,412 ahead", "$141,000 behind" or "On forecast", or null where there is no percentage to go with it. "On forecast" is judged on the percentage as shown. */
export function forecastGap(
  actual: number,
  forecast: number,
  attainmentPct: number | null,
): string | null {
  if (attainmentPct === null) return null;
  if (roundPoints(attainmentPct) === 100) return "On forecast";
  const gap = actual - forecast;
  const text = revenueFormatFor([gap])(Math.abs(gap));
  return `${text} ${gap > 0 ? "ahead" : "behind"}`;
}
