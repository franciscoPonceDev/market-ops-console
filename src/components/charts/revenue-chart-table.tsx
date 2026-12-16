"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import { anomaliesAt, type Anomaly } from "@/lib/anomalies";
import { formatPeriod } from "@/lib/format";
import { SERIES, type RevenuePoint } from "./revenue-series";

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

/** The chart's figures as a table, on request. Choosing a month here is the same as choosing its point. */
export function RevenueTable({
  label,
  points,
  anomalies,
  selected,
  format,
  onSelect,
}: {
  label: string;
  points: RevenuePoint[];
  anomalies: Anomaly[];
  selected: string;
  format: (amount: number) => string;
  onSelect: (period: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const tableId = useId();
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        aria-expanded={open}
        aria-controls={open ? tableId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        View as table
      </Button>
      {open ? (
        <div className="w-full rounded-control border border-line">
          <table
            id={tableId}
            aria-label={label}
            className="w-full text-small sm:text-body"
          >
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={`${TIGHT_HEAD} text-left`}>
                  Month
                </th>
                {SERIES.map(({ key, name }) => (
                  <th
                    key={key}
                    scope="col"
                    className={`${TIGHT_HEAD} text-right`}
                  >
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((point) => {
                const current = point.period === selected;
                const types = anomaliesAt(anomalies, point.period).map((a) =>
                  capitalize(a.type),
                );
                return (
                  <tr
                    key={point.period}
                    aria-current={current ? "true" : undefined}
                    className="border-b border-line last:border-b-0"
                  >
                    <th
                      scope="row"
                      className={`${TIGHT_CELL} text-left font-normal text-ink`}
                    >
                      <button
                        type="button"
                        aria-current={current ? "true" : undefined}
                        onClick={() => onSelect(point.period)}
                        className={`${TEXT_LINK} min-h-6`}
                      >
                        {formatPeriod(point.period)}
                      </button>
                      {current ? (
                        <span className="block text-muted">(Selected)</span>
                      ) : null}
                      {types.length > 0 ? (
                        <span className="block text-muted">
                          {[...new Set(types)].join(", ")}
                        </span>
                      ) : null}
                    </th>
                    {SERIES.map(({ key }) => (
                      <td
                        key={key}
                        className={`${TIGHT_CELL} text-right text-ink`}
                      >
                        {format(point[key])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
