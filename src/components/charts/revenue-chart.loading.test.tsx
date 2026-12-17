import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RevenueChart } from "./revenue-chart";
// Loaded up front, so the gated import doesn’t also spend the first wait on Recharts.
import "recharts";

// The drawing's code is held back until the test lets it through.
const gate = vi.hoisted(() => {
  let release: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { opened, release: () => release() };
});

vi.mock("./revenue-chart-plot", async (importOriginal) => {
  await gate.opened;
  return importOriginal();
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

describe("RevenueChart while the drawing's code loads", () => {
  it("shows everything but the drawing, with a visible Loading chart…, then the drawing", async () => {
    render(
      <RevenueChart
        label="Revenue, Germany"
        points={points}
        anomalies={[
          { period: "2026-02", type: "spike", text: "Revenue jumped." },
        ]}
        selected="2026-02"
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("Loading chart…")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Revenue, Germany" }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("list", { name: "Legend" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(3);
    expect(screen.getByTestId("chart-caption")).toHaveTextContent("Feb 2026");
    expect(screen.getByRole("list", { name: "Anomalies" })).toBeVisible();
    expect(screen.getByRole("button", { name: "View as table" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Jan 2026/ })).toBeNull();

    gate.release();
    expect(
      await screen.findByRole("button", { name: /^Jan 2026/ }),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText("Loading chart…")).toBeNull(),
    );
  });
});
