import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KpiTile } from "./kpi-tile";

const tile = (value: string, tintKey?: number) => (
  <KpiTile label="Revenue" value={value} tintKey={tintKey} />
);
const tint = (container: HTMLElement) => container.querySelector("[data-tint]");

describe("KpiTile tint", () => {
  it("is not there on the first render", () => {
    const { container } = render(tile("$1.68M", 0));
    expect(tint(container)).toBeNull();
  });

  it("flashes when the value changes along with the key", () => {
    const { container, rerender } = render(tile("$1.68M", 0));
    rerender(tile("$1.67M", 1));
    expect(tint(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("flashes when the first live value arrives together with the key", () => {
    const { container, rerender } = render(tile("$1.68M"));
    rerender(tile("$1.67M", 1));
    expect(tint(container)).not.toBeNull();
  });

  it("restarts on each change", () => {
    const { container, rerender } = render(tile("$1.68M", 0));
    rerender(tile("$1.67M", 1));
    const first = tint(container);
    rerender(tile("$1.66M", 2));
    expect(tint(container)).not.toBeNull();
    expect(tint(container)).not.toBe(first);
  });

  it("does not flash when the shown value is the same", () => {
    const { container, rerender } = render(tile("$1.68M", 0));
    rerender(tile("$1.68M", 1));
    expect(tint(container)).toBeNull();
  });

  it("does not flash when the value changes without the key, as in another view", () => {
    const { container, rerender } = render(tile("$1.68M", 3));
    rerender(tile("$0.90M", 3));
    expect(tint(container)).toBeNull();
  });

  it("does not flash without a key at all", () => {
    const { container, rerender } = render(tile("$1.68M"));
    rerender(tile("$1.67M"));
    expect(tint(container)).toBeNull();
  });

  it("does not flash when the key goes away, as when live is turned off", () => {
    const { container, rerender } = render(tile("$1.67M", 4));
    rerender(tile("$1.68M"));
    expect(tint(container)).toBeNull();
  });
});
