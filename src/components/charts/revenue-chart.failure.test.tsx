import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RevenueChart } from "./revenue-chart";

// The drawing's code can't be downloaded.
vi.mock("./revenue-chart-plot", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

const points = [
  { period: "2026-01", actual: 1_000_000, forecast: 1_100_000, priorYear: 9e5 },
  {
    period: "2026-02",
    actual: 2_000_000,
    forecast: 1_900_000,
    priorYear: 15e5,
  },
];

describe("RevenueChart when the drawing's code fails to load", () => {
  it("says so where the drawing was, and leaves the legend and table working", async () => {
    // React logs caught errors; they are expected here.
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <RevenueChart
        label="Revenue, Germany"
        points={points}
        anomalies={[]}
        selected="2026-02"
        onSelect={() => {}}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't show the revenue chart.",
    );
    expect(
      screen.getByRole("button", { name: /Reload page|Try again/ }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("list", { name: "Legend" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(3);
    expect(screen.getByTestId("chart-caption")).toBeVisible();
    expect(screen.getByRole("button", { name: "View as table" })).toBeVisible();
  });
});
