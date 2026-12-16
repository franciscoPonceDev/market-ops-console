import { z } from "zod";
import { STATUSES } from "@/lib/status";

const id = z.string().min(1);
const period = z.string();

const Named = z.object({ id, name: z.string() });

const Market = Named.extend({
  iso3: z.string().length(3),
  iso2: z.string().length(2),
  regionId: id,
  kpis: z.object({
    revenue: z.number(),
    growthPct: z.number(),
    sharePct: z.number(),
    forecastAttainmentPct: z.number(),
    status: z.enum(STATUSES),
    anomalies: z.array(
      z.object({ period, type: z.string(), note: z.string() }),
    ),
  }),
});

const SeriesRow = z.object({
  marketId: id,
  productId: id,
  period,
  actual: z.number(),
  forecast: z.number(),
  units: z.number(),
  priorYear: z.number(),
});

const Fields = z.object({
  meta: z.object({
    currency: z.string(),
    periods: z.array(period).min(1),
    latestPeriod: period,
    generatedAt: z.string(),
  }),
  regions: z.array(Named),
  products: z.array(Named),
  markets: z.array(Market),
  series: z.array(SeriesRow),
});

export const DatasetSchema = Fields.superRefine((data, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  const idSet = (kind: string, items: { id: string }[]) => {
    const ids = new Set(items.map((item) => item.id));
    if (ids.size !== items.length) fail(`duplicate ${kind} id`);
    return ids;
  };
  const regions = idSet("region", data.regions);
  const products = idSet("product", data.products);
  const markets = idSet("market", data.markets);

  for (const market of data.markets) {
    if (!regions.has(market.regionId)) fail(`unknown region ${market.regionId}`);
  }
  const rows = new Set<string>();
  for (const row of data.series) {
    if (!markets.has(row.marketId)) fail(`unknown market ${row.marketId}`);
    if (!products.has(row.productId)) fail(`unknown product ${row.productId}`);
    rows.add(`${row.marketId}|${row.productId}|${row.period}`);
  }
  const expected = markets.size * products.size * data.meta.periods.length;
  if (rows.size !== data.series.length) fail("duplicate series row");
  if (rows.size !== expected) fail("incomplete series");
});

export type Dataset = z.infer<typeof DatasetSchema>;
export type Region = Dataset["regions"][number];
export type Market = Dataset["markets"][number];
export type SeriesRow = Dataset["series"][number];
