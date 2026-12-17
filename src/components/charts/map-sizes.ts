import type { CSSProperties } from "react";

/** Panel sizes, in the units the shapes are drawn in. Shared with the loading placeholder, which has to match, so nothing shifts when the map arrives. */
export const WORLD_SIZE = { width: 600, height: 340 } as const;
export const INSET_SIZE = { width: 400, height: 340 } as const;

export const aspectOf = ({
  width,
  height,
}: {
  width: number;
  height: number;
}): CSSProperties => ({ aspectRatio: `${width} / ${height}` });

/** Side by side from this much room in the card, one above the other below it. */
export const PANELS_WITH_INSET =
  "grid items-start gap-3 @min-[48rem]:grid-cols-[3fr_2fr]";
