import type { CSSProperties } from "react";

/** A drawing's space, held while its code loads. It takes the drawing's own height, so the page doesn't move. */
export function ChartPlaceholder({
  className,
  style,
  hidden = false,
}: {
  className?: string;
  style?: CSSProperties;
  /** For a drawing that is hidden from assistive technology, so its placeholder is too. */
  hidden?: boolean;
}) {
  return (
    <div
      aria-hidden={hidden || undefined}
      style={style}
      className={`relative flex items-center justify-center text-body text-muted ${className ?? ""}`}
    >
      {/* Only the block pulses: fading text would drop below the contrast minimum. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-control bg-sunken motion-safe:animate-pulse"
      />
      <span className="relative">Loading chart…</span>
    </div>
  );
}
