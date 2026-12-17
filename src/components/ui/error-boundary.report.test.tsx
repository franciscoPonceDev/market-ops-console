import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { ErrorBoundary } from "./error-boundary";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const broken = new Error("secret internal detail");
function Fragile(): never {
  throw broken;
}

describe("ErrorBoundary reporting", () => {
  it("reports a failed card once, and not again when it redraws", () => {
    // React logs caught errors; they are expected here.
    vi.spyOn(console, "error").mockImplementation(() => {});
    // A new element each time, so React really redraws the boundary.
    const page = () => (
      <ErrorBoundary title="Alerts">
        <Fragile />
      </ErrorBoundary>
    );
    const { rerender } = render(page());
    rerender(page());
    rerender(page());
    expect(reportError).toHaveBeenCalledOnce();
    expect(reportError).toHaveBeenCalledWith("Card failed: Alerts", broken);
  });

  it("names a part without a title by its message", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("broken search");
    function BrokenSearch(): never {
      throw error;
    }
    render(
      <ErrorBoundary variant="inline" message="Search isn't available.">
        <BrokenSearch />
      </ErrorBoundary>,
    );
    expect(reportError).toHaveBeenCalledWith(
      "Card failed: Search isn't available.",
      error,
    );
  });
});
