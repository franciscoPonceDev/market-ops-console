import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusPill } from "./status-pill";

function iconMarkup(container: HTMLElement): string {
  return container.querySelector("svg")?.innerHTML ?? "";
}

describe("StatusPill", () => {
  it("shows a text label and a hidden icon, different for each status", () => {
    const shapes = new Set<string>();
    for (const [status, label] of [
      ["on_track", "On track"],
      ["at_risk", "At risk"],
      ["off_track", "Off track"],
    ] as const) {
      const { container, unmount } = render(<StatusPill status={status} />);
      expect(screen.getByText(label)).toBeVisible();
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      shapes.add(iconMarkup(container));
      unmount();
    }
    expect(shapes.size).toBe(3);
  });

  it("says Unknown for an unrecognised status", () => {
    render(<StatusPill status="banana" />);
    expect(screen.getByText("Unknown")).toBeVisible();
  });
});
