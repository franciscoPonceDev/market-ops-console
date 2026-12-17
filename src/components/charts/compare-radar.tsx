"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/cn";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Card } from "@/components/ui/card";
import { CHECKBOX_LABEL } from "@/components/ui/field-control";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { RadioRow } from "@/components/ui/radio-row";
import { StatusPill } from "@/components/ui/status-pill";
import { TableDisclosure } from "@/components/ui/table-disclosure";
import { TEXT_LINK } from "@/components/ui/text-link";
import { WhenNear } from "@/components/ui/when-near";
import { formatPeriod } from "@/lib/format";
import { useLatestParams } from "@/lib/latest-params";
import {
  MAX_COMPARED,
  resolveCompare,
  type CompareLevel,
} from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { CompareRadarTable } from "./compare-radar-table";
import { radarModel, type AxisKey, type RadarModel } from "./radar-model";
import { styleAt } from "./radar-series-styles";
import { radarHeight } from "./radar-sizes";
import { RadarVertex } from "./radar-vertex";
import { ChartPlaceholder } from "./chart-placeholder";

type Compare = { level: CompareLevel; ids: string[] };

const LEVELS = [
  { value: "region", label: "Regions" },
  { value: "market", label: "Markets" },
] as const;

// Recharts is most of the card's code, so the drawing loads apart from the rest.
// A loading option rather than a Suspense of our own: the tests' next/dynamic only shows that one.
const CompareRadarPlot = dynamic(() => import("./compare-radar-plot"), {
  loading: ({ error }) => <ChartPlaceholder error={error} className="h-full" />,
});

/** Shapes only: the radios, caption and table carry the information. */
function Chart({ model }: { model: RadarModel }) {
  return (
    <div
      aria-hidden="true"
      // The drawing's height is held here, so its placeholder takes the same space.
      className={cn(
        radarHeight(model.axes.length === 3),
        "text-caption [&_.recharts-polar-grid_circle]:stroke-line [&_.recharts-polar-grid_line]:stroke-line [&_.recharts-polar-grid_path]:stroke-line",
      )}
    >
      <WhenNear placeholder={<ChartPlaceholder className="h-full" />}>
        <CompareRadarPlot model={model} />
      </WhenNear>
    </div>
  );
}

/** One KPI's real figures. `shown` names what is compared and when. Holds its own choice, so changing it doesn't redraw the chart. */
function Figures({
  model,
  shown,
  chosenHereRef,
}: {
  model: RadarModel;
  shown: string;
  /** Set when the reader used a control in this card, so a change that follows is theirs. */
  chosenHereRef: RefObject<boolean>;
}) {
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
  // Say the figures when the reader's choice here changes. Otherwise, as on a live tick or a change from elsewhere on the page, empty it so old ones aren't left behind.
  useEffect(() => {
    const changed = announced.current !== choice;
    if (announcement.current)
      announcement.current.textContent =
        changed && chosenHereRef.current ? caption : "";
    if (changed) chosenHereRef.current = false;
    announced.current = choice;
  }, [choice, caption, chosenHereRef]);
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
        onChange={(next) => {
          chosenHereRef.current = true;
          setChosen(next);
        }}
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

/** What is compared, as the URL has it now: a choice shows at once, and a second quick one adds to it, while the drawing catches up. */
function Choices({
  dataset,
  node,
  compare,
  limitId,
  onCompare,
}: {
  dataset: Dataset;
  node: Node;
  compare: Compare;
  limitId: string;
  onCompare: (ids: string[]) => void;
}) {
  const latest = useLatestParams();
  const { level, ids } = latest
    ? resolveCompare(dataset, node, latest.compare)
    : compare;
  const choices = level === "market" ? dataset.markets : dataset.regions;
  return (
    <>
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
      <fieldset aria-describedby={limitId} className="flex flex-wrap gap-x-3">
        <legend className="text-body text-muted">
          {level === "market" ? "Markets" : "Regions"} to compare
        </legend>
        {choices.map(({ id, name }) => {
          const checked = ids.includes(id);
          return (
            <label key={id} className={cn(CHECKBOX_LABEL, "min-h-8")}>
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
  compare: Compare;
  hrefFor: (node: Node) => string;
  onCompare: (ids: string[]) => void;
}) {
  const { level, ids } = compare;
  const { productId } = node;
  const model = radarModel(dataset, { level, ids, productId, period });
  const limitId = useId();
  const chosenHereRef = useRef(false);
  const nameHeading = level === "market" ? "Market" : "Region";
  const title = `${nameHeading}s compared, ${formatPeriod(period)}`;

  return (
    <Card title="Compare" titleId="compare-radar" level={3}>
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 px-(--card-inset) py-3 @min-[56rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @min-[56rem]:grid-rows-[auto_1fr] @min-[56rem]:items-start @min-[56rem]:gap-x-6">
          <div className="flex flex-col gap-2">
            <Choices
              dataset={dataset}
              node={node}
              compare={compare}
              limitId={limitId}
              onCompare={(next) => {
                chosenHereRef.current = true;
                onCompare(next);
              }}
            />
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
            {/* Outside the hidden drawing, so a failure message can be read. */}
            <ErrorBoundary
              variant="inline"
              message="Couldn't show the radar chart."
            >
              <Chart model={model} />
            </ErrorBoundary>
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
              chosenHereRef={chosenHereRef}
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
