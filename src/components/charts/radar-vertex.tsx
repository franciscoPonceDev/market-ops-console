import type { Vertex } from "./radar-series-styles";

/** A point marker centred on x, y, in the current colour. */
export function RadarVertex({
  shape,
  x,
  y,
  series,
}: {
  shape: Vertex;
  x: number;
  y: number;
  series: string;
}) {
  const r = 4;
  const marks = { "data-series": series, "data-shape": shape };
  switch (shape) {
    case "circle":
      return <circle {...marks} cx={x} cy={y} r={r} fill="currentColor" />;
    case "ring":
      return (
        <circle
          {...marks}
          cx={x}
          cy={y}
          r={r}
          strokeWidth={2}
          stroke="currentColor"
          className="fill-surface"
        />
      );
    case "square":
      return (
        <rect
          {...marks}
          x={x - r}
          y={y - r}
          width={2 * r}
          height={2 * r}
          fill="currentColor"
        />
      );
    case "triangle":
      return (
        <path
          {...marks}
          d={`M${x} ${y - r - 1}L${x + r + 1} ${y + r}L${x - r - 1} ${y + r}Z`}
          fill="currentColor"
        />
      );
    case "cross":
      return (
        <path
          {...marks}
          d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`}
          strokeWidth={2}
          stroke="currentColor"
        />
      );
  }
}
