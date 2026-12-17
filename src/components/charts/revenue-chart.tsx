"use client";

import dynamic from "next/dynamic";
import { useId, useMemo, useState } from "react";
import { type Anomaly } from "@/lib/anomalies";
import { formatPeriod, revenueFormatFor } from "@/lib/format";
import { useAtClick } from "@/lib/latest-params";
import { useStableCallback } from "@/lib/use-stable-callback";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { WhenNear } from "@/components/ui/when-near";
import { ChartPlaceholder } from "./chart-placeholder";
import { RevenueTable } from "./revenue-chart-table";
import {
  describeMonth,
  REVENUE_CHART_SIZE,
  SERIES,
  type FormatAmount,
  type RevenuePoint,
} from "./revenue-series";

export type { RevenuePoint };

// Recharts is most of the chart's code, so the drawing loads apart from the rest.
// A loading option rather than a Suspense of our own: the tests' next/dynamic only shows that one.
const RevenueChartPlot = dynamic(() => import("./revenue-chart-plot"), {
  loading: ({ error }) => <Placeholder error={error} />,
});

function Placeholder({ error }: { error?: Error | null }) {
  return (
    <ChartPlaceholder
      error={error}
      style={{ height: REVENUE_CHART_SIZE.height }}
    />
  );
}

function summarize(
  label: string,
  points: RevenuePoint[],
  format: FormatAmount,
): string {
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last) return `${label}: no data.`;
  const low = points.reduce((a, b) => (b.actual < a.actual ? b : a), first);
  const high = points.reduce((a, b) => (b.actual > a.actual ? b : a), first);
  return `${label}, ${formatPeriod(first.period)} to ${formatPeriod(last.period)}. Actual revenue low ${format(low.actual)} in ${formatPeriod(low.period)}, high ${format(high.actual)} in ${formatPeriod(high.period)}.`;
}

const HINT =
  "Left and right arrow keys move to the next month, Home and End to the first and last. Enter selects the month.";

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
  const atClick = useAtClick();
  const hintId = useId();
  // The month focus is on, which the caption shows in place of the selected one.
  const [focused, setFocused] = useState<string | null>(null);
  const current = points.find((point) => point.period === selected);
  const captioned = points.find((point) => point.period === focused) ?? current;
  // Choosing the selected month again would only repeat the URL.
  const select = useStableCallback((period: string) => {
    if (period !== atClick.period(selected)) onSelect(period);
  });
  const format = useMemo(
    () =>
      revenueFormatFor(
        points.flatMap((p) => [p.actual, p.forecast, p.priorYear]),
      ),
    [points],
  );
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-lead font-semibold text-ink">{label}</h3>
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
                stroke="currentColor"
                strokeDasharray={series.dash}
                className={series.colour}
              />
            </svg>
            {series.name} ({series.style})
          </li>
        ))}
      </ul>
      <p id={hintId} hidden>
        {HINT}
      </p>
      {/* Recharts hard-codes greys on its axis and grid lines, so they are restyled with tokens. */}
      <div
        role="group"
        aria-label={summarize(label, points, format)}
        aria-describedby={hintId}
        className="text-caption [&_.recharts-cartesian-axis-line]:stroke-transparent [&_.recharts-cartesian-axis-tick-line]:stroke-transparent [&_.recharts-cartesian-grid_line]:stroke-line"
      >
        {/* Around the drawing only, so a failed download leaves the legend and table working. */}
        <ErrorBoundary
          variant="inline"
          message="Couldn't show the revenue chart."
        >
          {/* On a phone the chart starts just below the screen, so a wider margin would always download it. */}
          <WhenNear margin={150} placeholder={<Placeholder />}>
            <RevenueChartPlot
              points={points}
              anomalies={anomalies}
              selected={selected}
              format={format}
              onSelect={select}
              hintId={hintId}
              onFocusMonth={setFocused}
            />
          </WhenNear>
        </ErrorBoundary>
      </div>
      {captioned ? (
        <p data-testid="chart-caption" className="text-small text-ink">
          {describeMonth(captioned, format)}
        </p>
      ) : null}
      {anomalies.length > 0 ? (
        <ul aria-label="Anomalies" className="text-small text-ink">
          {anomalies.map(({ period, text }) => (
            <li key={`${period} ${text}`}>
              <span aria-hidden="true">◆ </span>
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
        format={format}
        onSelect={select}
      />
    </div>
  );
}
