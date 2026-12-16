export type Point = { x: number; y: number };

export const VIEW_WIDTH = 480;
export const VIEW_HEIGHT = 80;
const PAD = 10;

/** Maps values to points in the viewBox, first to last from left to right, low at the bottom. */
export function sparklinePoints(values: number[]): Point[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const innerWidth = VIEW_WIDTH - 2 * PAD;
  const innerHeight = VIEW_HEIGHT - 2 * PAD;
  return values.map((value, index) => ({
    x:
      values.length === 1
        ? VIEW_WIDTH / 2
        : PAD + (index / (values.length - 1)) * innerWidth,
    // A flat series has no span to scale by, so it sits on the middle line.
    y:
      span === 0
        ? VIEW_HEIGHT / 2
        : PAD + (1 - (value - min) / span) * innerHeight,
  }));
}

/** An SVG path through the points. */
export function linePath(points: Point[]): string {
  return points.map(({ x, y }, i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
}
