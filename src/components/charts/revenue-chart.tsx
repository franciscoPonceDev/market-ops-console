"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  usePlotArea,
  useXAxisScale,
  useYAxisScale,
  ZIndexLayer,
  XAxis,
  YAxis,
} from "recharts";
import type { Anomaly } from "@/lib/anomalies";
import { formatPeriod, formatRevenue } from "@/lib/format";
import { RevenueTable } from "./revenue-chart-table";

export type RevenuePoint = {
  period: string;
  actual: number;
  forecast: number;
  priorYear: number;
};

// The size before the chart is measured; the style then fills the card.
const SIZE = { width: 640, height: 240 };

/** The three series, told apart by dash pattern as well as colour. */
const SERIES = [
  {
    key: "actual",
    name: "Actual",
    style: "solid",
    dash: "0",
    stroke: "stroke-accent",
  },
  {
    key: "forecast",
    name: "Forecast",
    style: "dashed",
    dash: "6 4",
    stroke: "stroke-ink",
  },
  {
    key: "priorYear",
    name: "Prior year",
    style: "dotted",
    dash: "2 3",
    stroke: "stroke-muted",
  },
] as const;

function summarize(label: string, points: RevenuePoint[]): string {
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last) return `${label}: no data.`;
  const low = points.reduce((a, b) => (b.actual < a.actual ? b : a), first);
  const high = points.reduce((a, b) => (b.actual > a.actual ? b : a), first);
  return `${label}, ${formatPeriod(first.period)} to ${formatPeriod(last.period)}. Actual revenue low ${formatRevenue(low.actual)} in ${formatPeriod(low.period)}, high ${formatRevenue(high.actual)} in ${formatPeriod(high.period)}.`;
}

/** A month's figures in words. */
function describeMonth(point: RevenuePoint): string {
  return `${formatPeriod(point.period)}: actual ${formatRevenue(point.actual)}, forecast ${formatRevenue(point.forecast)}, prior year ${formatRevenue(point.priorYear)}.`;
}

const notesFor = (anomalies: Anomaly[], period: string) =>
  anomalies.filter((a) => a.period === period).map((a) => a.text);

// Above the lines, so the markers aren't drawn over.
const POINTS_Z_INDEX = 700;

/** One full-height button per month, placed on the chart's own scales. Recharts' dots can remount and drop focus, so these are ours. */
function MonthPoints({
  points,
  anomalies,
  selected,
  onSelect,
}: {
  points: RevenuePoint[];
  anomalies: Anomaly[];
  selected: string;
  onSelect: (period: string) => void;
}) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const plot = usePlotArea();
  const buttons = useRef(new Map<string, SVGGElement>());
  // Where the arrow keys have moved to; the selected month when focus is elsewhere.
  const [cursor, setCursor] = useState<string | null>(null);
  if (!xScale || !yScale || !plot) return null;
  const tabStop = cursor ?? selected;

  // Choosing the selected month again would only repeat the URL.
  const select = (period: string) => {
    if (period !== selected) onSelect(period);
  };

  function onKeyDown(event: KeyboardEvent, index: number, period: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(period);
      return;
    }
    // Alt+Left is the browser's Back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: points.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const target = points[to];
    if (target) buttons.current.get(target.period)?.focus();
  }
  const step = plot.width / Math.max(points.length - 1, 1);
  return (
    <ZIndexLayer zIndex={POINTS_Z_INDEX}>
      {points.map((point, index) => {
        const x = xScale(point.period) ?? 0;
        const y = yScale(point.actual) ?? 0;
        const current = point.period === selected;
        const notes = notesFor(anomalies, point.period);
        const size = current ? 8 : 6;
        return (
          <g
            key={point.period}
            role="button"
            tabIndex={point.period === tabStop ? 0 : -1}
            ref={(element) => {
              if (element) buttons.current.set(point.period, element);
              else buttons.current.delete(point.period);
            }}
            onFocus={() => setCursor(point.period)}
            onBlur={() => setCursor(null)}
            onClick={() => select(point.period)}
            onKeyDown={(event) => onKeyDown(event, index, point.period)}
            aria-label={[describeMonth(point), ...notes].join(" ")}
            aria-current={current ? "true" : undefined}
            className="group cursor-pointer outline-none"
          >
            <rect
              x={x - step / 2}
              y={plot.y}
              width={step}
              height={plot.height}
              fill="transparent"
              strokeWidth={2}
              className="stroke-transparent group-focus-visible:stroke-focus"
            />
            {current ? (
              <line
                x1={x}
                x2={x}
                y1={plot.y}
                y2={plot.y + plot.height}
                className="stroke-control"
              />
            ) : null}
            {notes.length > 0 ? (
              <path
                data-anomaly
                d={`M${x} ${y - size}L${x + size} ${y}L${x} ${y + size}L${x - size} ${y}Z`}
                strokeWidth={2}
                className="fill-at-risk-mark stroke-surface"
              />
            ) : (
              <circle
                cx={x}
                cy={y}
                r={current ? 6 : 2.5}
                strokeWidth={2}
                className="fill-accent stroke-surface"
              />
            )}
          </g>
        );
      })}
    </ZIndexLayer>
  );
}

/** Actual, forecast and prior-year revenue by month. */
export function RevenueChart({
  label,
  points,
  anomalies,
  selected,
  onSelect,
}: {
  label: string;
  points: RevenuePoint[];
  anomalies: Anomaly[];
  selected: string;
  onSelect: (period: string) => void;
}) {
  const current = points.find((point) => point.period === selected);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small text-muted">{label}</p>
      <ul
        aria-label="Legend"
        className="flex flex-wrap gap-x-4 text-small text-ink"
      >
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-2">
            <svg aria-hidden="true" width="24" height="8">
              <line
                x1="0"
                y1="4"
                x2="24"
                y2="4"
                strokeWidth={2}
                strokeDasharray={series.dash}
                className={series.stroke}
              />
            </svg>
            {series.name} ({series.style})
          </li>
        ))}
      </ul>
      {/* Recharts hard-codes greys on its axes and grid, so they are restyled with tokens. */}
      <div
        role="group"
        aria-label={summarize(label, points)}
        className="text-caption [&_.recharts-cartesian-axis-line]:stroke-control [&_.recharts-cartesian-axis-tick-line]:stroke-control [&_.recharts-cartesian-axis-tick-value]:fill-muted [&_.recharts-cartesian-grid_line]:stroke-line"
      >
        <LineChart
          data={points}
          responsive
          // An svg is an image to some screen readers, which would hide the month buttons.
          role="group"
          {...SIZE}
          style={{ width: "100%", height: SIZE.height }}
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="period"
            tickFormatter={(p: string) => formatPeriod(p)}
          />
          <YAxis tickFormatter={(v: number) => formatRevenue(v)} />
          {SERIES.map((series) => (
            <Line
              key={series.key}
              dataKey={series.key}
              className={series.stroke}
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray={series.dash}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
          ))}
          <MonthPoints
            points={points}
            anomalies={anomalies}
            selected={selected}
            onSelect={onSelect}
          />
        </LineChart>
      </div>
      {current ? (
        <p data-testid="chart-caption" className="text-small text-ink">
          {describeMonth(current)}
        </p>
      ) : null}
      {anomalies.length > 0 ? (
        <ul aria-label="Anomalies" className="text-small text-ink">
          {anomalies.map(({ period, text }) => (
            <li key={`${period} ${text}`}>
              <span aria-hidden="true" className="text-at-risk-mark">
                ◆{" "}
              </span>
              {formatPeriod(period)}. {text}
            </li>
          ))}
        </ul>
      ) : null}
      <RevenueTable
        label={label}
        points={points}
        anomalies={anomalies}
        selected={selected}
        onSelect={onSelect}
      />
    </div>
  );
}
