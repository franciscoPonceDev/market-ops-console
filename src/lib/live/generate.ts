import type { Dataset } from "@/lib/schemas/dataset";
import type { LiveUpdate } from "@/lib/schemas/live";

/** A number from 0 up to but not including 1, the same for the same text. */
function unitHash(text: string): number {
  let hash = 2166136261;
  for (const char of text) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) / 2 ** 32;
}

/** Each wave moves at most 2 from its start, so 2 * (0.01 + 0.005) keeps every figure within 3%. */
const MARKET_SWING = 0.01;
const PAIR_SWING = 0.005;

/** How far the wave is from where it started, from -2 to 2, and 0 at tick 0. */
function wave(key: string, tick: number): number {
  const phase = unitHash(`${key} phase`) * 2 * Math.PI;
  const length = 20 + unitHash(`${key} length`) * 40;
  return Math.sin(phase + (tick * 2 * Math.PI) / length) - Math.sin(phase);
}

export function liveUpdate(dataset: Dataset, tick: number): LiveUpdate {
  const period = dataset.meta.latestPeriod;
  return {
    tick,
    period,
    rows: dataset.series
      .filter((row) => row.period === period)
      .map(({ marketId, productId, actual, units }) => {
        const factor =
          1 +
          MARKET_SWING * wave(marketId, tick) +
          PAIR_SWING * wave(`${marketId} ${productId}`, tick);
        return {
          marketId,
          productId,
          actual: Math.round(actual * factor),
          units: Math.round(units * factor),
        };
      }),
  };
}
