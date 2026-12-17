import { useId } from "react";

/** An id that is safe inside url(#...); React's own contain colons. */
export function useHatchId(): string {
  return `hatch-${useId().replace(/\W/g, "")}`;
}

/** Diagonal lines on a plain ground, for "no data". Drawn in tokens, so it follows light and dark. */
export function HatchPattern({ id }: { id: string }) {
  return (
    <pattern
      id={id}
      width={6}
      height={6}
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width={6} height={6} className="fill-surface" />
      <line
        x1={0}
        y1={0}
        x2={0}
        y2={6}
        strokeWidth={2}
        className="stroke-control"
      />
    </pattern>
  );
}
