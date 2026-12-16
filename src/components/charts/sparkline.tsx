"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPeriod, formatRevenue } from "@/lib/format";
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  linePath,
  sparklinePoints,
} from "./sparkline-geometry";

export type SparklineSeries = { period: string; value: number }[];

const MARKER_RADIUS = 7;

/** What the line shows, in words: range, the selected month, and the extremes. */
function summarize(label: string, series: SparklineSeries, selected: string) {
  const first = series[0];
  const last = series.at(-1);
  const low = series.reduce(
    (a, b) => (b.value < a.value ? b : a),
    first ?? { period: "", value: 0 },
  );
  const high = series.reduce(
    (a, b) => (b.value > a.value ? b : a),
    first ?? { period: "", value: 0 },
  );
  const current = series.find((point) => point.period === selected);
  if (!first || !last) return `${label}: no data.`;
  const month = (period: string) => formatPeriod(period);
  return [
    `${label}, ${month(first.period)} to ${month(last.period)}.`,
    current
      ? `${month(current.period)}: ${formatRevenue(current.value)}.`
      : null,
    `Low ${formatRevenue(low.value)} in ${month(low.period)}, high ${formatRevenue(high.value)} in ${month(high.period)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** A line over every month with the selected month marked, a text caption, and a table on request. */
export function Sparkline({
  label,
  series,
  selected,
}: {
  label: string;
  series: SparklineSeries;
  selected: string;
}) {
  const [open, setOpen] = useState(false);
  const tableId = useId();
  const points = sparklinePoints(series.map((point) => point.value));
  const selectedIndex = series.findIndex((point) => point.period === selected);
  const marker = points[selectedIndex];
  const current = series[selectedIndex];
  const first = series[0];
  const last = series.at(-1);
  return (
    <div className="flex flex-col gap-2">
      {first && last ? (
        <p className="text-small text-muted">
          {label}, {formatPeriod(first.period)} to {formatPeriod(last.period)}
        </p>
      ) : null}
      <svg
        role="img"
        aria-label={summarize(label, series, selected)}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className="h-auto w-full"
      >
        <path
          d={linePath(points)}
          fill="none"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-accent"
        />
        {marker ? (
          <circle
            cx={marker.x}
            cy={marker.y}
            r={MARKER_RADIUS}
            strokeWidth={2}
            className="fill-accent stroke-surface"
          />
        ) : null}
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {current ? (
          <p className="text-small text-ink">
            {formatPeriod(current.period)}: {formatRevenue(current.value)}
          </p>
        ) : null}
        <Button
          aria-expanded={open}
          aria-controls={open ? tableId : undefined}
          onClick={() => setOpen((value) => !value)}
        >
          View as table
        </Button>
      </div>
      {open ? (
        <div className="overflow-hidden rounded-control border border-line">
          <table id={tableId} aria-label={label} className="w-full text-body">
            <thead>
              <tr className="border-b border-line">
                <th
                  scope="col"
                  className="px-3 py-1 text-left text-small font-medium text-muted"
                >
                  Month
                </th>
                <th
                  scope="col"
                  className="px-3 py-1 text-right text-small font-medium text-muted"
                >
                  Revenue
                </th>
              </tr>
            </thead>
            <tbody>
              {series.map((point) => {
                const isSelected = point.period === selected;
                return (
                  <tr
                    key={point.period}
                    aria-current={isSelected ? "true" : undefined}
                    className="border-b border-line last:border-b-0"
                  >
                    <th
                      scope="row"
                      className="h-8 px-3 text-left font-normal text-ink"
                    >
                      {formatPeriod(point.period)}
                      {isSelected ? (
                        <span className="text-muted"> (Selected)</span>
                      ) : null}
                    </th>
                    <td className="h-8 px-3 text-right text-ink">
                      {formatRevenue(point.value)}
                    </td>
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
