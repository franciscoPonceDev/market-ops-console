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
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import { factRows, firstIndexOfPeriod } from "@/lib/fact-rows";
import { formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { columns, DEFAULT_SORTING, features } from "./fact-columns";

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
    initialState: { sorting: DEFAULT_SORTING },
  });
  const rows = table.getRowModel().rows;
  const sorted = table.state.sorting[0];

  // The library's toggle would count the tie-breakers as sorted and start Market and Product from Z.
  const sortBy = (id: string, firstDirection: "asc" | "desc") =>
    table.setSorting([
      {
        id,
        desc: sorted?.id === id ? !sorted.desc : firstDirection === "desc",
      },
      ...DEFAULT_SORTING.filter((key) => key.id !== id),
    ]);

  const boxRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLTableSectionElement>(null);
  const [headHeight, setHeadHeight] = useState(0);
  useLayoutEffect(() => {
    setHeadHeight(headRef.current?.offsetHeight ?? 0);
  }, []);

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
    // Rows start below the header, which stays over the top of the box.
    scrollMargin: headHeight,
    scrollPaddingStart: headHeight,
    overscan: 8,
    useFlushSync: false,
  });

  // To the selected month on arrival and when the view or month changes, not on a re-sort.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  useEffect(() => {
    const index = firstIndexOfPeriod(
      rowsRef.current.map((row) => row.original),
      period,
    );
    if (index >= 0) virtualizer.scrollToIndex(index, { align: "start" });
  }, [virtualizer, data, period, headHeight]);

  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsId = useId();
  const items = virtualizer.getVirtualItems();
  let end = headHeight;
  const spacer = (height: number) =>
    height > 0 ? <tr aria-hidden="true" style={{ height }} /> : null;

  return (
    <Card title="Figures by month" titleId="fact-table" level={3}>
      <div className="flex flex-col gap-2 p-3">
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
                  className="flex min-h-8 items-center gap-2 text-body text-ink"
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
          style={{ scrollPaddingTop: headHeight }}
          className="relative isolate h-96 overflow-auto rounded-control border border-line"
        >
          <div className="w-max min-w-full">
            <table
              aria-labelledby="fact-table"
              aria-rowcount={rows.length + 1}
              className="w-full border-separate border-spacing-0 text-small sm:text-body"
            >
              <thead ref={headRef}>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id} aria-rowindex={1}>
                    {group.headers.map((header) => {
                      const meta = header.column.columnDef.meta;
                      const direction =
                        sorted?.id === header.column.id
                          ? sorted.desc
                            ? "descending"
                            : "ascending"
                          : undefined;
                      const Arrow =
                        direction === "ascending" ? ArrowUp : ArrowDown;
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={direction}
                          className={cn(
                            TIGHT_HEAD,
                            meta?.width,
                            "sticky top-0 z-10 border-b border-line bg-surface whitespace-nowrap",
                            meta?.align === "right"
                              ? "text-right"
                              : "text-left",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              sortBy(
                                header.column.id,
                                header.column.getFirstSortDir(),
                              );
                              virtualizer.scrollToOffset(0);
                            }}
                            className="inline-flex min-h-8 items-center gap-1 font-medium"
                          >
                            <table.FlexRender header={header} />
                            <Arrow
                              aria-hidden="true"
                              className={cn(
                                "size-3 shrink-0",
                                !direction && "invisible",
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
                        className={current ? "bg-sunken" : undefined}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className={cn(
                              TIGHT_CELL,
                              "border-b border-line whitespace-nowrap text-ink",
                              cell.column.columnDef.meta?.align === "right" &&
                                "text-right",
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
                              <span className="text-muted"> (Selected)</span>
                            ) : null}
                          </td>
                        ))}
                      </tr>
                    </Fragment>
                  );
                })}
                {spacer(virtualizer.getTotalSize() + headHeight - end)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>
  );
}
