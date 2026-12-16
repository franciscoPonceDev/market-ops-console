import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { formatPeriod } from "@/lib/format";
import { HeatMap } from "./heat-map";

// The grid's header and the table format every month when they redraw, so the calls count redraws.
vi.mock("@/lib/format", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/format")>();
  return { ...actual, formatPeriod: vi.fn(actual.formatPeriod) };
});

describe("HeatMap redraws", () => {
  it("changes only the caption on hover, with the table open", async () => {
    render(
      <HeatMap
        dataset={dataset}
        node={{}}
        period={dataset.meta.latestPeriod}
        metric="mom"
        hrefAt={(marketId, period) => `?market=${marketId}&period=${period}`}
        onSelectMetric={() => {}}
      />,
    );
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View heat map as table" }));
    vi.mocked(formatPeriod).mockClear();
    fireEvent.mouseEnter(
      screen.getByRole("link", { name: /^Germany, Mar 2026/ }),
    );
    expect(screen.getByTestId("heat-caption")).toHaveTextContent(
      "Germany, Mar 2026",
    );
    expect(formatPeriod).not.toHaveBeenCalled();
  });
});
