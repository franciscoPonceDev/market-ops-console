"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { presentationFor } from "@/components/ui/status-pill";
import { formatPeriod } from "@/lib/format";
import type { Ramp } from "@/lib/kpi-scale";
import { swatchClass, textClass } from "./map-colours";
import { HatchPattern, useHatchId } from "./map-hatch";
import type { HeatMapModel, HeatRow } from "./heat-map-model";

export type HeatCellRef = { marketId: string; period: string };

type GridProps = {
  model: HeatMapModel;
  /** The selected month. It marks a header and sets the first tab stop; the cells don't depend on it. */
  period: string;
  /** Names the grid, and so the metric. */
  label: string;
  /** Whether a status means anything in this view. */
  showStatus: boolean;
  hrefAt: (marketId: string, period: string) => string;
  /** The cell in focus or under the pointer, or null. */
  onActive: (cell: HeatCellRef | null) => void;
};

const cellId = ({ marketId, period }: HeatCellRef) => `${marketId} ${period}`;

function parseCell(value: string | null | undefined): HeatCellRef | null {
  const [marketId, period] = value?.split(" ") ?? [];
  return marketId && period ? { marketId, period } : null;
}

const monthOf = (period: string) => formatPeriod(period).split(" ")[0];

/** Text for screen readers only. Not `sr-only`: its text runs out of its 1px box, which the e2e spill check reports. Not 0px high, which some readers skip. */
export const READER_ONLY = "block h-px overflow-hidden [clip-path:inset(50%)]";

/** A market's name, with its status where one applies. The icon's space is kept either way, so a month change doesn't shift the grid. */
function MarketName({
  row,
  showStatus,
}: {
  row: HeatRow;
  showStatus: boolean;
}) {
  const status = showStatus ? presentationFor(row.status) : null;
  return (
    <>
      <span className="flex items-center gap-1">
        <span data-status-slot className="size-4 shrink-0">
          {status ? (
            <status.Icon
              aria-hidden="true"
              className={`size-4 ${status.mark}`}
            />
          ) : null}
        </span>
        {row.market}
      </span>
      {status ? <span className={READER_ONLY}>{status.label}</span> : null}
    </>
  );
}

type RowProps = {
  row: HeatRow;
  ramp: Ramp;
  showStatus: boolean;
  hatch: string;
  /** The month of this row's tab stop; null when another row holds it. */
  tabPeriod: string | null;
  hrefAt: GridProps["hrefAt"];
  onEnter: (cell: HeatCellRef) => void;
  onLeave: () => void;
  onFocusCell: (cell: HeatCellRef) => void;
  onBlurCell: () => void;
};

const Row = memo(function Row({
  row,
  ramp,
  showStatus,
  hatch,
  tabPeriod,
  hrefAt,
  onEnter,
  onLeave,
  onFocusCell,
  onBlurCell,
}: RowProps) {
  return (
    <tr>
      <th
        scope="row"
        className="sticky left-0 z-10 w-24 max-w-24 min-w-24 sm:w-32 sm:max-w-32 sm:min-w-32 bg-surface px-1 text-left text-small font-medium text-ink"
      >
        <MarketName row={row} showStatus={showStatus} />
      </th>
      {row.cells.map((cell) => {
        const at = { marketId: row.id, period: cell.period };
        return (
          // A set height lets the link fill a row made taller by a wrapped name.
          <td key={cell.period} className="h-px p-0">
            <InPlaceLink
              href={hrefAt(row.id, cell.period)}
              aria-label={cell.name}
              tabIndex={tabPeriod === cell.period ? 0 : -1}
              data-cell={cellId(at)}
              data-step={cell.step ?? "none"}
              onFocus={() => onFocusCell(at)}
              onBlur={onBlurCell}
              onMouseEnter={() => onEnter(at)}
              onMouseLeave={onLeave}
              // The outlines go on ::after, so the hatch can't cover them.
              className={`relative flex h-full min-h-6 min-w-7 items-center justify-center text-small font-medium whitespace-nowrap forced-color-adjust-none outline-none after:absolute after:inset-0 hover:after:outline-2 hover:after:-outline-offset-2 hover:after:outline-ink focus-visible:after:ring-4 focus-visible:after:ring-surface focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus focus-visible:after:ring-inset ${
                cell.step === null
                  ? "text-ink"
                  : `${swatchClass(ramp, cell.step)} ${textClass(ramp, cell.step)}`
              }`}
            >
              {cell.step === null ? (
                <svg aria-hidden="true" className="absolute inset-0 size-full">
                  <rect width="100%" height="100%" fill={`url(#${hatch})`} />
                </svg>
              ) : (
                <span aria-hidden="true">{cell.mark}</span>
              )}
              {cell.anomaly ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-0.5 size-1.5 rotate-45 bg-ink ring-1 ring-surface"
                />
              ) : null}
            </InPlaceLink>
          </td>
        );
      })}
    </tr>
  );
});

const cellAt = (target: EventTarget) =>
  (target as HTMLElement).closest("[data-cell]");

/** Markets by months. One tab stop, arrow keys inside; each cell links to that market in that month. Memoized: the card redraws on every hover. */
export const HeatMapGrid = memo(function HeatMapGrid({
  model,
  period,
  label,
  showStatus,
  hrefAt,
  onActive,
}: GridProps) {
  const { rows, periods, scale } = model;
  const hatch = useHatchId();
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  // The handlers below stay the same across renders, so rows only redraw for their own props.
  const report = useRef(onActive);
  useEffect(() => {
    report.current = onActive;
  });
  const focusedCell = useRef<HeatCellRef | null>(null);
  // Focus can scroll other cells under a pointer at rest, and the browser says the pointer entered them. Ignore that until it moves.
  const pointerResting = useRef(false);
  // The last cell focused stays the tab stop; the first market in the selected month until then.
  const [cursor, setCursor] = useState<HeatCellRef | null>(null);

  const cursorInView =
    cursor &&
    rows.some((row) => row.id === cursor.marketId) &&
    periods.includes(cursor.period);
  const stop: HeatCellRef | null = cursorInView
    ? cursor
    : rows[0]
      ? { marketId: rows[0].id, period }
      : null;

  const onFocusCell = useCallback((cell: HeatCellRef) => {
    focusedCell.current = cell;
    setCursor((prev) =>
      prev?.marketId === cell.marketId && prev.period === cell.period
        ? prev
        : cell,
    );
    report.current(cell);
  }, []);
  const onBlurCell = useCallback(() => {
    focusedCell.current = null;
    pointerResting.current = false;
    report.current(null);
  }, []);
  const onEnter = useCallback((cell: HeatCellRef) => {
    if (!pointerResting.current) report.current(cell);
  }, []);
  // Back to the cell in focus, if there is one.
  const onLeave = useCallback(() => report.current(focusedCell.current), []);

  // A cell removed by a view change sends no blur or mouseleave. Keep only one that still has focus.
  const shown = rows.map((row) => row.id).join() + periods.join();
  useEffect(() => {
    const active = document.activeElement;
    const cell = grid.current?.contains(active)
      ? parseCell(active?.getAttribute("data-cell"))
      : null;
    focusedCell.current = cell;
    report.current(cell);
  }, [shown]);

  // Set scrollLeft rather than scrollIntoView, which would move the page too.
  useEffect(() => {
    const box = scroller.current;
    const header = box?.querySelector<HTMLElement>('[aria-current="true"]');
    const sticky = box?.querySelector<HTMLElement>("th[scope=row]");
    if (!box || !header) return;
    const left = sticky?.offsetWidth ?? 0;
    const room = box.clientWidth - left - header.offsetWidth;
    box.scrollLeft = header.offsetLeft - left - room / 2;
  }, [period]);

  // The browser scrolls a focused cell only until a sliver shows, which can leave it under the names. Finish the job.
  function onFocus(event: FocusEvent<HTMLTableElement>) {
    pointerResting.current = true;
    const box = scroller.current;
    const names = box?.querySelector("th[scope=row]");
    const cell = cellAt(event.target);
    if (!box || !names || !cell) return;
    const edge = names.getBoundingClientRect().right;
    const at = cell.getBoundingClientRect();
    const end = box.getBoundingClientRect().left + box.clientWidth;
    if (at.left < edge) box.scrollLeft -= edge - at.left;
    else if (at.right > end) box.scrollLeft += at.right - end;
  }

  function onMouseMove(event: MouseEvent<HTMLTableElement>) {
    if (!pointerResting.current) return;
    pointerResting.current = false;
    const cell = parseCell(cellAt(event.target)?.getAttribute("data-cell"));
    if (cell) report.current(cell);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    // Other Alt, Ctrl and Meta combinations stay the browser's; Alt+Left is Back.
    if (event.altKey || event.metaKey) return;
    if (event.ctrlKey && event.key !== "Home" && event.key !== "End") return;
    const at = parseCell(
      (event.target as HTMLElement).getAttribute?.("data-cell"),
    );
    if (!at) return;
    const row = rows.findIndex((r) => r.id === at.marketId);
    const col = periods.indexOf(at.period);
    if (row < 0 || col < 0) return;
    const lastRow = rows.length - 1;
    const lastCol = periods.length - 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [row, Math.max(col - 1, 0)],
      ArrowRight: [row, Math.min(col + 1, lastCol)],
      ArrowUp: [Math.max(row - 1, 0), col],
      ArrowDown: [Math.min(row + 1, lastRow), col],
      Home: [event.ctrlKey ? 0 : row, 0],
      End: [event.ctrlKey ? lastRow : row, lastCol],
    };
    const to = moves[event.key];
    if (!to) return;
    event.preventDefault();
    const target = rows[to[0]]?.id;
    const month = periods[to[1]];
    if (!target || !month) return;
    grid.current
      ?.querySelector<HTMLElement>(`[data-cell="${target} ${month}"]`)
      ?.focus();
  }

  const years = periods.reduce<{ year: string; span: number }[]>(
    (groups, p) => {
      const year = p.slice(0, 4);
      const last = groups[groups.length - 1];
      if (last?.year === year) last.span += 1;
      else groups.push({ year, span: 1 });
      return groups;
    },
    [],
  );

  return (
    <div
      ref={scroller}
      data-scroll-x
      className="isolate overflow-x-auto scroll-pl-24 sm:scroll-pl-32"
    >
      {/* The hatch is defined once here, for every empty cell. */}
      <svg aria-hidden="true" focusable="false" className="absolute size-0">
        <defs>
          <HatchPattern id={hatch} />
        </defs>
      </svg>
      <table
        ref={grid}
        // A grid, not a plain table: it has arrow keys and one tab stop.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
        role="grid"
        aria-label={label}
        aria-readonly="true"
        onFocus={onFocus}
        onMouseMove={onMouseMove}
        onKeyDown={onKeyDown}
        className="border-separate border-spacing-0"
      >
        <colgroup span={1} />
        {years.map(({ year, span }) => (
          <colgroup key={year} span={span} />
        ))}
        <thead>
          <tr>
            <th
              scope="col"
              rowSpan={2}
              className="sticky left-0 z-10 w-24 min-w-24 sm:w-32 sm:min-w-32 bg-surface"
            >
              <span className={READER_ONLY}>Market</span>
            </th>
            {years.map(({ year, span }) => (
              <th
                key={year}
                scope="colgroup"
                colSpan={span}
                className="px-1 text-left text-small font-medium text-muted"
              >
                {year}
              </th>
            ))}
          </tr>
          <tr>
            {periods.map((p) => (
              <th
                key={p}
                scope="col"
                aria-current={p === period ? "true" : undefined}
                // Arrow keys never reach a header, so its name carries the selection into each cell.
                aria-label={
                  p === period ? `${monthOf(p)}, selected` : undefined
                }
                className={`min-w-7 text-center text-caption text-muted ${p === period ? "font-bold text-ink underline" : "font-normal"}`}
              >
                {monthOf(p)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row
              key={row.id}
              row={row}
              ramp={scale.ramp}
              showStatus={showStatus}
              hatch={hatch}
              tabPeriod={stop?.marketId === row.id ? stop.period : null}
              hrefAt={hrefAt}
              onEnter={onEnter}
              onLeave={onLeave}
              onFocusCell={onFocusCell}
              onBlurCell={onBlurCell}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
});
