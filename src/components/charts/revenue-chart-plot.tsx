"use client";

import { memo, useRef, useState, type KeyboardEvent } from "react";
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
import { anomaliesAt, type Anomaly } from "@/lib/anomalies";
import { formatAxisRevenue, formatPeriod } from "@/lib/format";
import {
  describeMonth,
  REVENUE_CHART_SIZE,
  SERIES,
  type FormatAmount,
  type RevenuePoint,
} from "./revenue-series";

// Room for a whole marker on the first and last months.
const END_PADDING = { left: 10, right: 10 };

// Recharts sets the label colour inline, so a class can't change it.
const TICK = { fill: "var(--muted)" };

// Above the lines, so the markers aren't drawn over.
const POINTS_Z_INDEX = 700;

/** One full-height button per month, placed on the chart's own scales. Recharts' dots can remount and drop focus, so these are ours. */
function MonthPoints({
  points,
  anomalies,
  selected,
  format,
  onSelect,
  hintId,
  onFocusMonth,
}: {
  points: RevenuePoint[];
  anomalies: Anomaly[];
  selected: string;
  format: FormatAmount;
  onSelect: (period: string) => void;
  hintId: string;
  onFocusMonth: (period: string | null) => void;
}) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const plot = usePlotArea();
  const buttons = useRef(new Map<string, SVGGElement>());
  // Where the arrow keys have moved to; the selected month when focus is elsewhere.
  const [cursor, setCursor] = useState<string | null>(null);
  if (!xScale || !yScale || !plot) return null;
  const tabStop = cursor ?? selected;

  function onKeyDown(event: KeyboardEvent, index: number, period: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(period);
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
  const step =
    (plot.width - END_PADDING.left - END_PADDING.right) /
    Math.max(points.length - 1, 1);
  return (
    <ZIndexLayer zIndex={POINTS_Z_INDEX}>
      {points.map((point, index) => {
        const x = xScale(point.period) ?? 0;
        const y = yScale(point.actual) ?? 0;
        // The end columns stop at the plot's edges, so the focus ring isn't cut off.
        const left = Math.max(x - step / 2, plot.x);
        const right = Math.min(x + step / 2, plot.x + plot.width);
        const current = point.period === selected;
        const notes = anomaliesAt(anomalies, point.period).map((a) => a.text);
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
            onFocus={() => {
              setCursor(point.period);
              onFocusMonth(point.period);
            }}
            onBlur={() => {
              setCursor(null);
              onFocusMonth(null);
            }}
            onClick={() => onSelect(point.period)}
            onKeyDown={(event) => onKeyDown(event, index, point.period)}
            aria-label={[describeMonth(point, format), ...notes].join(" ")}
            // Screen readers often skip a group's description, so the month Tab reaches has it too.
            aria-describedby={point.period === tabStop ? hintId : undefined}
            aria-current={current ? "true" : undefined}
            className="group cursor-pointer outline-none"
          >
            <rect
              x={left}
              y={plot.y}
              width={right - left}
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
                // Ink, because amber means the "At risk" status.
                d={`M${x} ${y - size}L${x + size} ${y}L${x} ${y + size}L${x - size} ${y}Z`}
                strokeWidth={2}
                className="fill-ink stroke-surface"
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

/** The lines and the month buttons. Apart from the rest of the chart, because Recharts is most of its code. */
function RevenueChartPlot({
  points,
  anomalies,
  selected,
  format,
  onSelect,
  hintId,
  onFocusMonth,
}: {
  points: RevenuePoint[];
  anomalies: Anomaly[];
  selected: string;
  format: FormatAmount;
  onSelect: (period: string) => void;
  hintId: string;
  onFocusMonth: (period: string | null) => void;
}) {
  return (
    <LineChart
      data={points}
      responsive
      // An svg is an image to some screen readers, which would hide the month buttons.
      role="group"
      {...REVENUE_CHART_SIZE}
      style={{ width: "100%", height: REVENUE_CHART_SIZE.height }}
      accessibilityLayer={false}
    >
      <CartesianGrid vertical={false} />
      <XAxis
        dataKey="period"
        padding={END_PADDING}
        tick={TICK}
        tickFormatter={(p: string) => formatPeriod(p)}
      />
      <YAxis tick={TICK} tickFormatter={(v: number) => formatAxisRevenue(v)} />
      {SERIES.map((series) => (
        <Line
          key={series.key}
          dataKey={series.key}
          // Colours the line through currentColor; Recharts puts the class on a wrapper.
          className={series.colour}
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
        format={format}
        onSelect={onSelect}
        hintId={hintId}
        onFocusMonth={onFocusMonth}
      />
    </LineChart>
  );
}

// Memoised: the card around it redraws as focus moves between months, for its caption.
export default memo(RevenueChartPlot);
