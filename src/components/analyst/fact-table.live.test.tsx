import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { liveUpdate } from "@/lib/live/generate";
import { overlayLive } from "@/lib/live/overlay";
import type { Node } from "@/lib/selectors";
import { stubTableLayout } from "@/test/stub-table-layout";
import { FactTable } from "./fact-table";

stubTableLayout();

const hrefAt = () => "?";
const live = overlayLive(dataset, liveUpdate(dataset, 5));
const latest = dataset.meta.latestPeriod;
const earlier = dataset.meta.periods[10] ?? latest;

const scrollTo = vi.fn();

beforeEach(() => {
  scrollTo.mockClear();
  Element.prototype.scrollTo = scrollTo;
});
afterEach(() => Reflect.deleteProperty(Element.prototype, "scrollTo"));

function show(data = dataset, node: Node = {}, period = latest) {
  const table = (next: {
    data: typeof dataset;
    node: Node;
    period: string;
  }) => (
    <FactTable
      dataset={next.data}
      node={next.node}
      period={next.period}
      hrefAt={hrefAt}
    />
  );
  const view = render(table({ data, node, period }));
  scrollTo.mockClear();
  return {
    change: (
      next: Partial<{ data: typeof dataset; node: Node; period: string }>,
    ) => view.rerender(table({ data, node, period, ...next })),
  };
}

describe("FactTable under live figures", () => {
  it("does not scroll when only the figures change", () => {
    const { change } = show();
    change({ data: live });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("still scrolls when the month changes", () => {
    const { change } = show();
    change({ period: earlier });
    expect(scrollTo).toHaveBeenCalled();
  });

  it("still scrolls when the view changes", () => {
    const { change } = show();
    change({ node: { marketId: "de" } });
    expect(scrollTo).toHaveBeenCalled();
  });
});
