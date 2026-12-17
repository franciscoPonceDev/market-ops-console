import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { liveUpdate } from "@/lib/live/generate";
import { overlayLive } from "@/lib/live/overlay";
import type { Node } from "@/lib/selectors";
import { HeatMap } from "./heat-map";

const live = overlayLive(dataset, liveUpdate(dataset, 12));
const latest = dataset.meta.latestPeriod;

function show(data: typeof dataset, node: Node = {}) {
  const map = (next: { data: typeof dataset; node: Node }) => (
    <HeatMap
      dataset={next.data}
      node={next.node}
      period={latest}
      metric="attainment"
      hrefAt={(marketId, period) => `?market=${marketId}&period=${period}`}
      onSelectMetric={() => {}}
    />
  );
  const view = render(map({ data, node }));
  return {
    change: (next: Partial<{ data: typeof dataset; node: Node }>) =>
      view.rerender(map({ data, node, ...next })),
  };
}

const caption = () => screen.getByTestId("heat-caption");
const germany = () => screen.getByRole("link", { name: /^Germany, May 2026/ });

describe("HeatMap under live figures", () => {
  it("keeps the hovered cell's caption when the figures change, showing the new figure", () => {
    const { change } = show(dataset);
    fireEvent.mouseEnter(germany());
    const before = caption().textContent;
    expect(before).toMatch(/^Germany, May 2026/);
    change({ data: live });
    expect(caption().textContent).toMatch(/^Germany, May 2026/);
    expect(caption().textContent).not.toBe(before);
  });

  it("still clears the hover when a view change removes the cell", () => {
    const { change } = show(dataset);
    fireEvent.mouseEnter(germany());
    change({ node: { regionId: "na" } });
    expect(caption()).toHaveTextContent(/arrow keys/);
    change({ node: {} });
    expect(caption()).toHaveTextContent(/arrow keys/);
  });
});
