import {
  aspectOf,
  INSET_SIZE,
  PANELS_WITH_INSET,
  WORLD_SIZE,
} from "./map-sizes";

/** The panels' size, held while their code loads. It uses the same sizes and layout, so the page doesn't move. */
export function MapPanelsPlaceholder({ inset }: { inset: boolean }) {
  const block = "rounded-control bg-sunken motion-safe:animate-pulse";
  return (
    <div aria-hidden="true" className="@container">
      <div className={inset ? PANELS_WITH_INSET : undefined}>
        <div className="flex flex-col gap-1">
          {inset ? <p className="text-small">&nbsp;</p> : null}
          <div style={aspectOf(WORLD_SIZE)} className={block} />
        </div>
        {inset ? (
          <div className="flex flex-col gap-1">
            <p className="text-small">&nbsp;</p>
            <div style={aspectOf(INSET_SIZE)} className={block} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
