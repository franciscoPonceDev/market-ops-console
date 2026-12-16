import {
  columnVisibilityFeature,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
} from "@tanstack/react-table";
import type { FactRow } from "@/lib/fact-rows";
import {
  formatChange,
  formatCompact,
  formatCurrency,
  formatPercent,
  formatPeriod,
} from "@/lib/format";

export const features = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
  sortedRowModel: createSortedRowModel(),
});

const column = createColumnHelper<typeof features, FactRow>();

type NumberKey =
  | "actual"
  | "forecast"
  | "units"
  | "priorYear"
  | "momPct"
  | "yoyPct"
  | "attainmentPct";

const figure = (
  key: NumberKey,
  header: string,
  width: string,
  format: (value: number | null) => string,
) =>
  column.accessor((row) => row[key] ?? undefined, {
    id: key,
    header,
    cell: ({ row }) => format(row.original[key]),
    meta: { width, align: "right" },
    sortFn: sortFn_basic,
    sortUndefined: "last",
  });

const dollars = (value: number | null) =>
  value === null ? "–" : formatCurrency(value);

/** Month, Market and Product identify a row, so they can't be hidden. */
export const columns = column.columns([
  column.accessor("period", {
    header: "Month",
    cell: ({ row }) => formatPeriod(row.original.period),
    meta: { width: "w-40" },
    sortFn: sortFn_basic,
    enableHiding: false,
  }),
  column.accessor("market", {
    header: "Market",
    meta: { width: "w-36" },
    sortFn: sortFn_text,
    enableHiding: false,
  }),
  column.accessor("product", {
    header: "Product",
    meta: { width: "w-28" },
    sortFn: sortFn_text,
    enableHiding: false,
  }),
  figure("actual", "Revenue", "w-28", dollars),
  figure("forecast", "Forecast", "w-28", dollars),
  figure("units", "Units", "w-20", (v) =>
    v === null ? "–" : formatCompact(v),
  ),
  figure("priorYear", "Prior year", "w-28", dollars),
  figure("momPct", "MoM", "w-20", (v) => formatChange(v)),
  figure("yoyPct", "YoY", "w-20", (v) => formatChange(v)),
  figure("attainmentPct", "Vs forecast", "w-28", (v) =>
    v === null ? "–" : formatPercent(v),
  ),
]);

/** Newest month first, then market and product. */
export const DEFAULT_SORTING = [
  { id: "period", desc: true },
  { id: "market", desc: false },
  { id: "product", desc: false },
];
