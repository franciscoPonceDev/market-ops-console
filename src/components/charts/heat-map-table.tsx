"use client";

import { memo, useLayoutEffect, useRef, useState } from "react";
import {
  READER_ONLY,
  ROW_HOVER,
  TIGHT_CELL,
  TIGHT_HEAD,
} from "@/components/ui/table-cell";
import { formatPeriod } from "@/lib/format";
import type { HeatMapModel } from "./heat-map-model";

/** Whether an element's content is wider than the element, kept up to date as either changes size. */
function useOverflows() {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setOverflows(box.scrollWidth > box.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return { ref, overflows };
}

/** The grid's figures as a table, months down and markets across. Memoized: the card redraws on every hover. */
export const HeatMapTable = memo(function HeatMapTable({
  id,
  label,
  model,
  period,
}: {
  id: string;
  label: string;
  model: HeatMapModel;
  /** The selected month. */
  period: string;
}) {
  const { ref, overflows } = useOverflows();
  return (
    <div
      ref={ref}
      data-scroll-x
      // A scroll box needs a way in for the keyboard; nothing inside it is focusable.
      {...(overflows
        ? { role: "region", "aria-label": `${label}, scrollable`, tabIndex: 0 }
        : {})}
      // Relative, so the hidden "No data" texts stay inside the box and don't widen the page. Isolated, so the sticky months stay under the page header.
      className="relative isolate overflow-x-auto"
    >
      {/* The table sits in a box as wide as itself, so the scroll box clips the box and not the table. */}
      <div className="w-max min-w-full">
        <table
          id={id}
          aria-label={label}
          className="w-full border-separate border-spacing-0 text-small sm:text-body"
        >
          <thead>
            <tr>
              <th
                scope="col"
                className={`${TIGHT_HEAD} sticky left-0 z-10 bg-surface text-left`}
              >
                Month
              </th>
              {model.rows.map((row) => (
                <th
                  key={row.id}
                  scope="col"
                  className={`${TIGHT_HEAD} text-right whitespace-nowrap`}
                >
                  {row.market}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {model.periods.map((month, i) => {
              const current = month === period;
              return (
                <tr
                  key={month}
                  aria-current={current ? "true" : undefined}
                  className={`group ${ROW_HOVER}`}
                >
                  <th
                    scope="row"
                    className={`${TIGHT_CELL} sticky left-0 z-10 bg-surface text-left font-normal whitespace-nowrap text-ink transition-colors group-[:hover:not([aria-current=true])]:bg-hover`}
                  >
                    {formatPeriod(month)}
                    {current ? (
                      <span className="block text-muted">(Selected)</span>
                    ) : null}
                  </th>
                  {model.rows.map((row) => {
                    const cell = row.cells[i];
                    return (
                      <td
                        key={row.id}
                        className={`${TIGHT_CELL} text-right whitespace-nowrap text-ink`}
                      >
                        {cell?.value == null ? (
                          <>
                            <span aria-hidden="true">–</span>
                            {/* Not sr-only: its text would run out of a narrow cell. */}
                            <span className={READER_ONLY}>No data</span>
                          </>
                        ) : (
                          <>
                            {cell.text}
                            {cell.note ? (
                              <span className="ml-auto block max-w-40 whitespace-normal text-muted">
                                {cell.note}
                              </span>
                            ) : null}
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
});
