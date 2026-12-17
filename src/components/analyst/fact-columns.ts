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
  formatCompact,
  formatCurrency,
  formatPercent,
  formatPeriod,
  formatSignedPercent,
} from "@/lib/format";
import type { Totals } from "@/lib/selectors";

export const features = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
  sortedRowModel: createSortedRowModel(),
});

const column = createColumnHelper<typeof features, FactRow>();

const figure = (
  key: keyof Totals,
  header: string,
  width: string,
  format: (value: number) => string,
) =>
  column.accessor((row) => row[key] ?? undefined, {
    id: key,
    header,
    cell: ({ row }) => {
      const value = row.original[key];
      return value === null ? "–" : format(value);
    },
    meta: { width, align: "right" },
    sortFn: sortFn_basic,
    sortUndefined: "last",
  });

/** Month, Market and Product identify a row, so they can't be hidden. */
export const columns = column.columns([
  column.accessor("period", {
    header: "Month",
    cell: ({ row }) => formatPeriod(row.original.period),
    meta: { width: "w-24" },
    sortFn: sortFn_basic,
    enableHiding: false,
  }),
  column.accessor("market", {
    header: "Market",
    meta: { width: "w-28" },
    sortFn: sortFn_text,
    enableHiding: false,
  }),
  column.accessor("product", {
    header: "Product",
    meta: { width: "w-24" },
    sortFn: sortFn_text,
    enableHiding: false,
  }),
  figure("actual", "Revenue", "w-24", formatCurrency),
  figure("forecast", "Forecast", "w-24", formatCurrency),
  figure("units", "Units", "w-16", formatCompact),
  figure("priorYear", "Prior year", "w-24", formatCurrency),
  figure("momPct", "MoM", "w-16", formatSignedPercent),
  figure("yoyPct", "YoY", "w-16", formatSignedPercent),
  figure("attainmentPct", "Vs forecast", "w-24", formatPercent),
]);
