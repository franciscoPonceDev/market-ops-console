export type Vertex = "circle" | "square" | "triangle" | "cross" | "ring";

/** One per compared series, told apart by dash and vertex shape as well as colour. */
const SERIES_STYLES: readonly {
  colour: string;
  dash: string;
  shape: Vertex;
}[] = [
  { colour: "text-series-1", dash: "0", shape: "circle" },
  { colour: "text-series-2", dash: "8 4", shape: "square" },
  { colour: "text-series-3", dash: "2 3", shape: "triangle" },
  { colour: "text-series-4", dash: "10 3 2 3", shape: "cross" },
  { colour: "text-series-5", dash: "16 4", shape: "ring" },
];

/** The style of a series by its place in the comparison, the same in the legend and the drawing. */
export const styleAt = (index: number) =>
  SERIES_STYLES[index % SERIES_STYLES.length] ?? SERIES_STYLES[0]!;
