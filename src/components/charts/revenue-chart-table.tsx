"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import type { Anomaly } from "@/lib/anomalies";
import { formatPeriod } from "@/lib/format";
import type { RevenuePoint } from "./revenue-chart";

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
                {["Actual", "Forecast", "Prior year"].map((name) => (
                  <th
                    key={name}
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
                const types = anomalies
                  .filter((a) => a.period === point.period)
                  .map((a) => capitalize(a.type));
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
                        onClick={() => {
                          if (!current) onSelect(point.period);
                        }}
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
                    {[point.actual, point.forecast, point.priorYear].map(
                      (value, i) => (
                        <td
                          key={i}
                          className={`${TIGHT_CELL} text-right text-ink`}
                        >
                          {format(value)}
                        </td>
                      ),
                    )}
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
