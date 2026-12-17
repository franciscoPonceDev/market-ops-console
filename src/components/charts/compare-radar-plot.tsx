"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
} from "recharts";
import { cn } from "@/lib/cn";
import { type RadarModel } from "./radar-model";
import { radarHeight } from "./radar-sizes";
import { SERIES_STYLES } from "./radar-series-styles";
import { RadarVertex } from "./radar-vertex";

// Recharts sets the label colour inline, so a class can't change it.
const TICK = { fill: "var(--muted)" };

const styleAt = (index: number) =>
  SERIES_STYLES[index % SERIES_STYLES.length] ?? SERIES_STYLES[0]!;

/** The shapes. Apart from the rest of the card, because Recharts is most of its code. */
export default function CompareRadarPlot({ model }: { model: RadarModel }) {
  const triangle = model.axes.length === 3;
  const data = model.axes.map((axis) => ({
    axis: axis.label,
    ...Object.fromEntries(
      model.series.map((row) => [row.id, row.values[axis.key]?.score]),
    ),
  }));
  return (
    <>
      <RadarChart
        data={data}
        responsive
        className={cn(
          "w-full",
          // A triangle needs less height than a shape with more axes.
          radarHeight(triangle),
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
    </>
  );
}
