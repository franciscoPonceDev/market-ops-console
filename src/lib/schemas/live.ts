import "@/lib/zod-without-eval";
import { z } from "zod";
import type { Dataset } from "@/lib/schemas/dataset";

/** About 58 days of 5 second ticks, far more than a session needs. */
const MAX_TICK = 1_000_000;

const tickSchema = z.number().int().min(0).max(MAX_TICK);

/** A tick as it arrives in a query string: plain digits only, so "" and null are not read as 0. */
export const tickParamSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(tickSchema);

const LiveRow = z.object({
  marketId: z.string(),
  productId: z.string(),
  actual: z.number(),
  units: z.number(),
});

const LiveUpdateFields = z.object({
  tick: tickSchema,
  period: z.string(),
  rows: z.array(LiveRow),
});

export type LiveUpdate = z.infer<typeof LiveUpdateFields>;

/** One update for the latest month: every market and product exactly once. */
export function liveUpdateSchema(dataset: {
  meta: Pick<Dataset["meta"], "latestPeriod">;
  markets: Pick<Dataset["markets"][number], "id">[];
  products: Pick<Dataset["products"][number], "id">[];
}) {
  const markets = new Set(dataset.markets.map(({ id }) => id));
  const products = new Set(dataset.products.map(({ id }) => id));
  return LiveUpdateFields.superRefine((update, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (update.period !== dataset.meta.latestPeriod)
      fail(`period must be ${dataset.meta.latestPeriod}`);
    const seen = new Set<string>();
    for (const row of update.rows) {
      if (!markets.has(row.marketId)) fail(`unknown market ${row.marketId}`);
      if (!products.has(row.productId))
        fail(`unknown product ${row.productId}`);
      seen.add(`${row.marketId} ${row.productId}`);
    }
    if (seen.size !== update.rows.length) fail("duplicate row");
    if (seen.size !== markets.size * products.size) fail("incomplete rows");
  });
}
