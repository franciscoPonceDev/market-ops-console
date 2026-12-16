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

export const DatasetSchema = z.object({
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

export type Dataset = z.infer<typeof DatasetSchema>;
export type Region = Dataset["regions"][number];
export type Market = Dataset["markets"][number];
export type SeriesRow = Dataset["series"][number];
