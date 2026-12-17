import type { CSSProperties } from "react";

/** A drawing's space, held while its code loads. It takes the drawing's own height, so the page doesn't move. */
export function ChartPlaceholder({
  className,
  style,
  error,
  label = "Loading chart…",
}: {
  className?: string;
  style?: CSSProperties;
  /** What next/dynamic hands over when the code failed to download. It is thrown, so the card's error boundary shows it. */
  error?: Error | null;
  label?: string;
}) {
  if (error) throw error;
  return (
    <div
      style={style}
      className={`relative flex items-center justify-center text-body text-muted ${className ?? ""}`}
    >
      {/* Only the block pulses: fading text would drop below the contrast minimum. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-control bg-sunken motion-safe:animate-pulse"
      />
      <span className="relative">{label}</span>
    </div>
  );
}
