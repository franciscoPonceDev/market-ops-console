"use client";

import { useTable, type RowData } from "@tanstack/react-table";
import {
  defaultRangeExtractor,
  useVirtualizer,
  type Range,
} from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import {
  READER_ONLY,
  TIGHT_CELL,
  TIGHT_HEAD,
} from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import { factRows, firstIndexOfPeriod } from "@/lib/fact-rows";
import { formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { columns, features } from "./fact-columns";

declare module "@tanstack/react-table" {
  // The type parameters have to match the library's to merge with them.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TFeatures, TData extends RowData, TValue> {
    width?: string;
    align?: "right";
  }
}

/** A first guess; each row is measured once it is drawn. */
const ROW_HEIGHT = 32;

/** Every market, product and month of the view, sortable, drawing only the rows in sight. */
export function FactTable({
  dataset,
  node,
  period,
  hrefAt,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  hrefAt: (marketId: string, productId: string, period: string) => string;
}) {
  const { regionId, marketId, productId } = node;
  // `node` is a new object every render; its ids aren't.
  const data = useMemo(
    () => factRows(dataset, { regionId, marketId, productId }),
    [dataset, regionId, marketId, productId],
  );
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => `${row.marketId}|${row.productId}|${row.period}`,
    // Prior year starts hidden, to make room; Columns brings it back.
    initialState: {
      sorting: [{ id: "period", desc: true }],
      columnVisibility: { priorYear: false },
    },
    enableSortingRemoval: false,
  });
  const rows = table.getRowModel().rows;

  const boxRef = useRef<HTMLDivElement>(null);

  // The focused row stays drawn when scrolled away, so focus doesn't fall to the page.
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rangeExtractor = useCallback(
    (range: Range) => {
      const shown = defaultRangeExtractor(range);
      const focused = focusedId
        ? rows.findIndex((row) => row.id === focusedId)
        : -1;
      return focused < 0 || shown.includes(focused)
        ? shown
        : [...shown, focused].sort((a, b) => a - b);
    },
    [focusedId, rows],
  );

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => boxRef.current,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: (index) => rows[index]?.id ?? index,
    rangeExtractor,
    overscan: 8,
    useFlushSync: false,
  });

  // To the selected month on arrival and when the view or month changes, not on a re-sort or when live figures change a row's values.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  useEffect(() => {
    const index = firstIndexOfPeriod(
      rowsRef.current.map((row) => row.original),
      period,
    );
    if (index >= 0) virtualizer.scrollToIndex(index, { align: "start" });
  }, [virtualizer, regionId, marketId, productId, period]);

  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsId = useId();
  const items = virtualizer.getVirtualItems();
  let end = 0;
  const spacer = (height: number) =>
    height > 0 ? <tr aria-hidden="true" style={{ height }} /> : null;

  return (
    <Card title="Figures by month" titleId="fact-table" level={3}>
      <div className="flex flex-col gap-2 px-(--card-inset) py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-small text-muted">
            {rows.length.toLocaleString("en-US")} rows.
          </p>
          <Button
            aria-expanded={columnsOpen}
            aria-controls={columnsOpen ? columnsId : undefined}
            onClick={() => setColumnsOpen((open) => !open)}
          >
            Columns
          </Button>
        </div>
        {columnsOpen ? (
          <fieldset
            id={columnsId}
            aria-label="Columns shown"
            className="flex flex-wrap gap-x-4 gap-y-1"
          >
            {table
              .getAllLeafColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <label
                  key={column.id}
                  className="-mx-1 flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-1 text-body text-ink transition-colors hover:bg-hover"
                >
                  <input
                    type="checkbox"
                    checked={column.getIsVisible()}
                    onChange={column.getToggleVisibilityHandler()}
                    className="size-4 accent-accent"
                  />
                  {String(column.columnDef.header)}
                </label>
              ))}
          </fieldset>
        ) : null}
        <div
          ref={boxRef}
          data-scroll-x
          role="region"
          aria-label="Figures by month, scrollable"
          // A scroll box needs a way in for the keyboard.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          // Square at the top: rounded corners there let a line of the scrolled rows show above the sticky header.
          className="relative isolate h-96 scroll-pt-11 overflow-auto rounded-b-control border border-line"
        >
          <div className="w-max min-w-full">
            <table
              aria-labelledby="fact-table"
              aria-rowcount={rows.length + 1}
              className="w-full border-separate border-spacing-0 text-small sm:text-body"
            >
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id} aria-rowindex={1}>
                    {group.headers.map((header) => {
                      const meta = header.column.columnDef.meta;
                      const sorted = header.column.getIsSorted();
                      const Arrow = sorted === "asc" ? ArrowUp : ArrowDown;
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={
                            sorted
                              ? sorted === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                          className={cn(
                            TIGHT_HEAD,
                            meta?.width,
                            "sticky -top-px z-10 border-t border-b border-t-surface border-b-line bg-surface whitespace-nowrap",
                            meta?.align === "right"
                              ? "text-right"
                              : "text-left",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              header.column.toggleSorting();
                              virtualizer.scrollToOffset(0);
                            }}
                            className="inline-flex min-h-8 items-center gap-1 rounded-control font-medium transition-colors hover:text-ink hover:underline"
                          >
                            <table.FlexRender header={header} />
                            <Arrow
                              aria-hidden="true"
                              className={cn(
                                "size-3 shrink-0",
                                !sorted && "invisible",
                              )}
                            />
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {items.map((item) => {
                  const row = rows[item.index];
                  if (!row) return null;
                  const gap = item.start - end;
                  end = item.end;
                  const current = row.original.period === period;
                  return (
                    <Fragment key={row.id}>
                      {spacer(gap)}
                      <tr
                        ref={virtualizer.measureElement}
                        data-index={item.index}
                        aria-rowindex={item.index + 2}
                        aria-current={current ? "true" : undefined}
                        className={
                          current
                            ? "bg-sunken"
                            : "transition-colors hover:bg-hover"
                        }
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className={cn(
                              TIGHT_CELL,
                              "border-b border-line whitespace-nowrap text-ink",
                              cell.column.columnDef.meta?.align === "right" &&
                                "text-right",
                              cell.column.id === "period" &&
                                current &&
                                "font-semibold",
                            )}
                          >
                            {cell.column.id === "market" ? (
                              <InPlaceLink
                                href={hrefAt(
                                  row.original.marketId,
                                  row.original.productId,
                                  row.original.period,
                                )}
                                aria-label={`${row.original.market}, ${row.original.product}, ${formatPeriod(row.original.period)}`}
                                className={TEXT_LINK}
                                onFocus={() => setFocusedId(row.id)}
                                onBlur={() => setFocusedId(null)}
                              >
                                {row.original.market}
                              </InPlaceLink>
                            ) : (
                              <table.FlexRender cell={cell} />
                            )}
                            {cell.column.id === "period" && current ? (
                              <span className={READER_ONLY}> (Selected)</span>
                            ) : null}
                          </td>
                        ))}
                      </tr>
                    </Fragment>
                  );
                })}
                {spacer(virtualizer.getTotalSize() - end)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>
  );
}
