/** The drawing's height. A triangle needs less than a shape with more axes. The placeholder uses it too, so the page doesn't move. */
export const radarHeight = (triangle: boolean) =>
  triangle ? "h-72 @min-[56rem]:h-104" : "h-80 @min-[56rem]:h-112";
