"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
} from "recharts";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { RadioRow } from "@/components/ui/radio-row";
import { StatusPill } from "@/components/ui/status-pill";
import { TableDisclosure } from "@/components/ui/table-disclosure";
import { TEXT_LINK } from "@/components/ui/text-link";
import { formatPeriod } from "@/lib/format";
import {
  MAX_COMPARED,
  resolveCompare,
  type CompareLevel,
} from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { CompareRadarTable } from "./compare-radar-table";
import { radarModel, type AxisKey, type RadarModel } from "./radar-model";
import { SERIES_STYLES } from "./radar-series-styles";
import { RadarVertex } from "./radar-vertex";

const LEVELS = [
  { value: "region", label: "Regions" },
  { value: "market", label: "Markets" },
] as const;

// Recharts sets the label colour inline, so a class can't change it.
const TICK = { fill: "var(--muted)" };

const styleAt = (index: number) =>
  SERIES_STYLES[index % SERIES_STYLES.length] ?? SERIES_STYLES[0]!;

/** Shapes only: the radios, caption and table carry the information. */
function Chart({ model }: { model: RadarModel }) {
  const triangle = model.axes.length === 3;
  const data = model.axes.map((axis) => ({
    axis: axis.label,
    ...Object.fromEntries(
      model.series.map((row) => [row.id, row.values[axis.key]?.score]),
    ),
  }));
  return (
    <div
      aria-hidden="true"
      className="text-caption [&_.recharts-polar-grid_circle]:stroke-line [&_.recharts-polar-grid_line]:stroke-line [&_.recharts-polar-grid_path]:stroke-line"
    >
      <RadarChart
        data={data}
        responsive
        className={cn(
          "w-full",
          // A triangle needs less height than a shape with more axes.
          triangle ? "h-72 @min-[56rem]:h-104" : "h-80 @min-[56rem]:h-112",
        )}
        // Room for the axis labels on a narrow card, where three axes put one at the lower left.
        outerRadius="60%"
        // A triangle reaches further above its centre than below it, so it sits lower to leave less empty space under it.
        cy={triangle ? "55%" : "50%"}
        // The lowest score sits on a ring, so a shape never collapses into the centre.
        innerRadius="20%"
        accessibilityLayer={false}
      >
        <PolarGrid />
        <PolarAngleAxis dataKey="axis" tick={TICK} />
        {/* Fixed, so the outer edge is the best of all peers, not of those compared. */}
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        {model.series.map((row, index) => {
          const style = styleAt(index);
          return (
            <Radar
              key={row.id}
              dataKey={row.id}
              // Colours through currentColor; Recharts puts the class on a wrapper.
              className={style.colour}
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray={style.dash}
              fill="none"
              isAnimationActive={false}
              activeDot={false}
              // Recharts draws the dots outside the series' wrapper, so they take the colour themselves.
              dot={({ key, cx, cy }) => (
                <g key={key} className={style.colour}>
                  <RadarVertex
                    series={row.id}
                    shape={style.shape}
                    x={cx ?? 0}
                    y={cy ?? 0}
                  />
                </g>
              )}
            />
          );
        })}
      </RadarChart>
    </div>
  );
}

/** One KPI's real figures. `shown` names what is compared and when. Holds its own choice, so changing it doesn't redraw the chart. */
function Figures({ model, shown }: { model: RadarModel; shown: string }) {
  const [chosen, setChosen] = useState<AxisKey>("revenue");
  const axis = model.axes.find((a) => a.key === chosen) ?? model.axes[0];
  const caption = axis
    ? `${axis.label}: ${model.series
        .map((row) => `${row.name} ${row.values[axis.key]?.text ?? "no data"}`)
        .join(", ")}.`
    : "";
  const choice = `${axis?.key} ${shown}`;
  const announcement = useRef<HTMLParagraphElement>(null);
  const announced = useRef(choice);
  // Say the figures when the reader's choice changes. When only the figures change, as on a live tick, empty it so old ones aren't left behind.
  useEffect(() => {
    if (announcement.current)
      announcement.current.textContent =
        announced.current === choice ? "" : caption;
    announced.current = choice;
  }, [choice, caption]);
  if (!axis) return null;
  return (
    <>
      <RadioRow
        legend="Show figures for"
        legendVisible
        wrap
        name="compare-kpi"
        options={model.axes.map((a) => ({
          value: a.key,
          label: a.label,
        }))}
        value={axis.key}
        onChange={setChosen}
      />
      <p data-testid="radar-caption" className="text-small text-ink">
        {caption}
      </p>
      <p
        ref={announcement}
        data-testid="radar-announcement"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />
    </>
  );
}

/** Compares regions or markets across KPIs, each scaled against all its peers. */
export function CompareRadar({
  dataset,
  node,
  period,
  compare,
  hrefFor,
  onCompare,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  compare: { level: CompareLevel; ids: string[] };
  hrefFor: (node: Node) => string;
  onCompare: (ids: string[]) => void;
}) {
  const { level, ids } = compare;
  const { productId } = node;
  const model = radarModel(dataset, { level, ids, productId, period });
  const limitId = useId();
  const nameHeading = level === "market" ? "Market" : "Region";
  const choices = level === "market" ? dataset.markets : dataset.regions;
  const title = `${nameHeading}s compared, ${formatPeriod(period)}`;

  return (
    <Card title="Compare" titleId="compare-radar" level={3}>
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 px-(--card-inset) py-3 @min-[56rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @min-[56rem]:grid-rows-[auto_1fr] @min-[56rem]:items-start @min-[56rem]:gap-x-6">
          <div className="flex flex-col gap-2">
            <RadioRow
              legend="Compare by"
              legendVisible
              name="compare-level"
              options={LEVELS}
              value={level}
              onChange={(next) =>
                onCompare(resolveCompare(dataset, node, null, next).ids)
              }
            />
            <fieldset
              aria-describedby={limitId}
              className="flex flex-wrap gap-x-3"
            >
              <legend className="text-body text-muted">
                {nameHeading}s to compare
              </legend>
              {choices.map(({ id, name }) => {
                const checked = ids.includes(id);
                return (
                  <label
                    key={id}
                    className="-mx-1 flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-1 text-body text-ink transition-colors hover:bg-hover has-[:disabled]:cursor-not-allowed has-[:disabled]:text-muted has-[:disabled]:hover:bg-transparent"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      // At least one stays, and no more than the styles can tell apart.
                      disabled={
                        checked ? ids.length === 1 : ids.length >= MAX_COMPARED
                      }
                      onChange={() =>
                        onCompare(
                          checked ? ids.filter((x) => x !== id) : [...ids, id],
                        )
                      }
                      className="size-4 accent-accent"
                    />
                    {name}
                  </label>
                );
              })}
            </fieldset>
            <p id={limitId} className="text-small text-muted">
              Pick 1 to {MAX_COMPARED}.
            </p>
            <ul
              aria-label="Compared"
              className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink"
            >
              {model.series.map((row, index) => {
                const style = styleAt(index);
                return (
                  <li key={row.id} className="flex items-center gap-2">
                    <svg
                      aria-hidden="true"
                      width="28"
                      height="12"
                      className={style.colour}
                    >
                      <line
                        x1="0"
                        y1="6"
                        x2="28"
                        y2="6"
                        strokeWidth={2}
                        stroke="currentColor"
                        strokeDasharray={style.dash}
                      />
                      <RadarVertex
                        series={`legend-${row.id}`}
                        shape={style.shape}
                        x={14}
                        y={6}
                      />
                    </svg>
                    <InPlaceLink href={hrefFor(row.node)} className={TEXT_LINK}>
                      {row.name}
                    </InPlaceLink>
                    {row.status ? <StatusPill status={row.status} /> : null}
                  </li>
                );
              })}
            </ul>
          </div>
          {/* Decorative and unfocusable, so where it sits in the source doesn't matter; wide cards put it in the right column. */}
          <div className="@min-[56rem]:col-start-2 @min-[56rem]:row-span-2 @min-[56rem]:row-start-1">
            <Chart model={model} />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-small text-muted">
              Scores run from 0 (lowest) to 100 (highest) of all{" "}
              {model.peerCount} {level}s: inner ring to outer edge on the chart.
            </p>
            {model.omitted.includes("Share") ? (
              <p className="text-small text-muted">
                Share is only known for markets, all products, in{" "}
                {formatPeriod(dataset.meta.latestPeriod)}.
              </p>
            ) : null}
            <Figures
              model={model}
              shown={[level, ...ids, period, productId].join(" ")}
            />
          </div>
          <div className="@min-[56rem]:col-span-2">
            <TableDisclosure label="View comparison as table">
              {(tableId) => (
                <CompareRadarTable
                  id={tableId}
                  label={title}
                  nameHeading={nameHeading}
                  model={model}
                  hrefFor={hrefFor}
                />
              )}
            </TableDisclosure>
          </div>
        </div>
      </div>
    </Card>
  );
}
