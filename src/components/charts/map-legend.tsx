import { presentationFor } from "@/components/ui/status-pill";
import { STATUSES } from "@/lib/status";
import type { KpiScale, StepIndex } from "@/lib/kpi-scale";
import { HatchPattern, useHatchId } from "./map-hatch";
import { swatchClass, textClass } from "./map-colours";

/** What each colour means, in ranges. "No data" is listed only when a market in view has none. */
export function MapLegend({
  scale,
  noData,
  label = "Colour key",
  marks,
  anomaly = false,
}: {
  scale: KpiScale;
  noData: boolean;
  /** The list's name. */
  label?: string;
  /** Puts each step's mark in its swatch, as a heat map cell shows it. */
  marks?: (step: StepIndex) => string;
  /** Lists the anomaly diamond. */
  anomaly?: boolean;
}) {
  const hatch = useHatchId();
  return (
    <ul
      aria-label={label}
      className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink"
    >
      {scale.steps.map((step) => (
        <li key={step.index} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            data-step={step.index}
            className={`${marks ? `flex h-4 min-w-7 items-center justify-center text-caption font-medium ${textClass(scale.ramp, step.index)}` : "size-4"} shrink-0 rounded-control border border-data-outline forced-color-adjust-none ${swatchClass(scale.ramp, step.index)}`}
          >
            {marks?.(step.index)}
          </span>
          {step.label}
        </li>
      ))}
      {noData ? (
        <li className="flex items-center gap-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 rounded-control border border-data-outline"
          >
            <defs>
              <HatchPattern id={hatch} />
            </defs>
            <rect width={16} height={16} fill={`url(#${hatch})`} />
          </svg>
          No data
        </li>
      ) : null}
      {anomaly ? (
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rotate-45 bg-ink forced-color-adjust-none"
          />
          Anomaly noted
        </li>
      ) : null}
    </ul>
  );
}

/** The status icons, so the chips and the table read the same way. */
export function StatusKey({ label = "Status key" }: { label?: string }) {
  return (
    <ul
      aria-label={label}
      className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink"
    >
      {STATUSES.map((status) => {
        const { label, Icon, mark } = presentationFor(status);
        return (
          <li key={status} className="flex items-center gap-1">
            <Icon aria-hidden="true" className={`size-4 shrink-0 ${mark}`} />
            {label}
          </li>
        );
      })}
    </ul>
  );
}
