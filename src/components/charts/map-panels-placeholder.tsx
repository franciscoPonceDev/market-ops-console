import { ChartPlaceholder } from "./chart-placeholder";
import {
  aspectOf,
  INSET_SIZE,
  PANELS_WITH_INSET,
  WORLD_SIZE,
} from "./map-sizes";

/** The panels' size, held while their code loads. It uses the same sizes and layout, so the page doesn't move. */
export function MapPanelsPlaceholder({
  inset,
  error,
}: {
  inset: boolean;
  /** What next/dynamic hands over when the code failed to download. */
  error?: Error | null;
}) {
  return (
    <div className="@container">
      <div className={inset ? PANELS_WITH_INSET : undefined}>
        <div className="flex flex-col gap-1">
          {inset ? (
            <p aria-hidden="true" className="text-small">
              &nbsp;
            </p>
          ) : null}
          <ChartPlaceholder
            style={aspectOf(WORLD_SIZE)}
            label="Loading map…"
            error={error}
          />
        </div>
        {inset ? (
          <div className="flex flex-col gap-1">
            <p aria-hidden="true" className="text-small">
              &nbsp;
            </p>
            <div
              aria-hidden="true"
              style={aspectOf(INSET_SIZE)}
              className="rounded-control bg-sunken motion-safe:animate-pulse"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
