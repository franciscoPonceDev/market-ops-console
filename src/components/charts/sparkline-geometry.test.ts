import { describe, expect, it } from "vitest";
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  linePath,
  sparklinePoints,
} from "./sparkline-geometry";

const finite = (points: { x: number; y: number }[]) =>
  points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));

describe("sparklinePoints", () => {
  it("spreads a normal series across the width, with the low at the bottom and the high at the top", () => {
    const points = sparklinePoints([10, 30, 20]);
    expect(points).toHaveLength(3);
    const [first, middle, last] = points;
    if (!first || !middle || !last) throw new Error("missing points");
    expect(first.x).toBeLessThan(middle.x);
    expect(middle.x).toBeLessThan(last.x);
    expect(first.x).toBeGreaterThan(0);
    expect(last.x).toBeLessThan(VIEW_WIDTH);
    expect(middle.y).toBeLessThan(last.y);
    expect(last.y).toBeLessThan(first.y);
    expect(first.y).toBeLessThan(VIEW_HEIGHT);
    expect(middle.y).toBeGreaterThan(0);
  });

  it("centres a flat series vertically without NaN", () => {
    const points = sparklinePoints([5, 5, 5]);
    expect(finite(points)).toBe(true);
    expect(points.map((p) => p.y)).toEqual([
      VIEW_HEIGHT / 2,
      VIEW_HEIGHT / 2,
      VIEW_HEIGHT / 2,
    ]);
  });

  it("centres a single value", () => {
    expect(sparklinePoints([7])).toEqual([
      { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2 },
    ]);
  });

  it("gives no points for an empty series", () => {
    expect(sparklinePoints([])).toEqual([]);
  });
});

describe("linePath", () => {
  it("joins points into a path", () => {
    expect(
      linePath([
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ]),
    ).toBe("M1 2 L3 4");
    expect(linePath([])).toBe("");
  });
});
