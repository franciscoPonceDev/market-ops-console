/** Header and body cells of the compact tables inside cards. Add the alignment where they are used. */
export const TABLE_HEAD =
  "px-1 py-1 text-small font-medium text-muted first:pl-(--card-inset) last:pr-(--card-inset) sm:px-2";
export const TABLE_CELL =
  "h-8 px-1 first:pl-(--card-inset) last:pr-(--card-inset) sm:px-2";

/** Tighter cells for tables with many figures, so they fit at 320px. */
export const TIGHT_HEAD =
  "px-1 py-1 text-small font-medium text-muted first:pl-2 last:pr-2 sm:px-2 sm:first:pl-(--cell-edge) sm:last:pr-(--cell-edge)";
export const TIGHT_CELL =
  "h-8 px-1 first:pl-2 last:pr-2 sm:px-2 sm:first:pl-(--cell-edge) sm:last:pr-(--cell-edge)";

/** Text for screen readers only. Not `sr-only`: its text runs out of its 1px box, which the e2e spill check reports. Not 0px high, which some readers skip. */
export const READER_ONLY = "block h-px overflow-hidden [clip-path:inset(50%)]";

/** Body row hover, to read across a row. A current row (aria-current) keeps its own look. */
export const ROW_HOVER =
  "transition-colors not-aria-[current=true]:hover:bg-hover";
