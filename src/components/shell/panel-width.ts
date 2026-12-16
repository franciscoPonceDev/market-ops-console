/** Assistant panel limits, in CSS pixels. */
export const PANEL_MIN = 280;
export const PANEL_DEFAULT = 360;
export const PANEL_MAX = 560;
export const PANEL_STEP = 16;

export function clampPanelWidth(width: number): number {
  return Math.min(PANEL_MAX, Math.max(PANEL_MIN, width));
}

/**
 * New width for a key press on the resize handle, or null if the key is not
 * one the handle uses. The handle sits on the panel's left edge, so moving
 * left widens the panel.
 */
export function widthAfterKey(width: number, key: string): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampPanelWidth(width + PANEL_STEP);
    case "ArrowRight":
      return clampPanelWidth(width - PANEL_STEP);
    case "Home":
      return PANEL_MIN;
    case "End":
      return PANEL_MAX;
    default:
      return null;
  }
}
