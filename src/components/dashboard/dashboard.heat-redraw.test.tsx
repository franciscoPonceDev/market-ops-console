import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { selectionHref } from "@/lib/selection";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy chart isn’t spent importing it.
import "@/components/charts/revenue-chart-plot";

// Each cell builds its link when it redraws, so the calls count redraws.
vi.mock("@/lib/selection", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/selection")>();
  return { ...actual, selectionHref: vi.fn(actual.selectionHref) };
});

describe("Dashboard heat map redraws", () => {
  it("redraws only the row with the tab stop when another month is chosen", async () => {
    render(<Dashboard dataset={dataset} />, {
      wrapper: withNuqsTestingAdapter({
        searchParams: "?period=2026-03",
        hasMemory: true,
      }),
    });
    const february = await screen.findByRole("button", { name: /^Feb 2026:/ });
    vi.mocked(selectionHref).mockClear();
    await userEvent.setup().click(february);
    await screen.findByRole("heading", {
      level: 2,
      name: "Portfolio, Feb 2026",
    });
    // Only heat map cells link to a month other than the chosen one.
    const cells = vi
      .mocked(selectionHref)
      .mock.calls.filter(
        ([to]) => to.period !== "2026-02" && to.period !== "2026-03",
      );
    expect(cells.length).toBeLessThanOrEqual(dataset.meta.periods.length);
  });
});
