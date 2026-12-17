import { describe, expect, it } from "vitest";
import {
  PANEL_DEFAULT,
  PANEL_MAX,
  PANEL_MIN,
  PANEL_STEP,
  clampPanelWidth,
  widthAfterClick,
  widthAfterKey,
} from "./panel-width";

describe("clampPanelWidth", () => {
  it("keeps widths inside the limits", () => {
    expect(clampPanelWidth(PANEL_MIN - 100)).toBe(PANEL_MIN);
    expect(clampPanelWidth(PANEL_MAX + 100)).toBe(PANEL_MAX);
    expect(clampPanelWidth(PANEL_DEFAULT)).toBe(PANEL_DEFAULT);
  });
});

describe("widthAfterKey", () => {
  it("widens on ArrowLeft and narrows on ArrowRight, as the handle is on the left edge", () => {
    expect(widthAfterKey(PANEL_DEFAULT, "ArrowLeft")).toBe(
      PANEL_DEFAULT + PANEL_STEP,
    );
    expect(widthAfterKey(PANEL_DEFAULT, "ArrowRight")).toBe(
      PANEL_DEFAULT - PANEL_STEP,
    );
  });

  it("never steps past the limits", () => {
    expect(widthAfterKey(PANEL_MAX, "ArrowLeft")).toBe(PANEL_MAX);
    expect(widthAfterKey(PANEL_MIN, "ArrowRight")).toBe(PANEL_MIN);
  });

  it("jumps to the limits on Home and End", () => {
    expect(widthAfterKey(PANEL_DEFAULT, "Home")).toBe(PANEL_MIN);
    expect(widthAfterKey(PANEL_DEFAULT, "End")).toBe(PANEL_MAX);
  });

  it("returns null for other keys so the caller can leave them alone", () => {
    expect(widthAfterKey(PANEL_DEFAULT, "a")).toBeNull();
    expect(widthAfterKey(PANEL_DEFAULT, "ArrowUp")).toBeNull();
  });
});

describe("widthAfterClick", () => {
  it("steps to the next preset above the width, then back to the minimum", () => {
    expect(widthAfterClick(PANEL_MIN)).toBe(PANEL_DEFAULT);
    expect(widthAfterClick(PANEL_DEFAULT)).toBe(PANEL_MAX);
    expect(widthAfterClick(PANEL_MAX)).toBe(PANEL_MIN);
  });

  it("goes to the next one above a width between presets", () => {
    expect(widthAfterClick(PANEL_MIN + 1)).toBe(PANEL_DEFAULT);
    expect(widthAfterClick(PANEL_DEFAULT + 1)).toBe(PANEL_MAX);
  });
});
