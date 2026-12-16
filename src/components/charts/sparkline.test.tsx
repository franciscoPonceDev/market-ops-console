import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Sparkline } from "./sparkline";
import { linePath, sparklinePoints } from "./sparkline-geometry";

const series = [
  { period: "2026-01", value: 1_000_000 },
  { period: "2026-02", value: 3_000_000 },
  { period: "2026-03", value: 2_000_000 },
];

const renderSparkline = () =>
  render(
    <Sparkline label="Revenue, Germany" series={series} selected="2026-02" />,
  );

describe("Sparkline", () => {
  it("is an image named by a text summary", () => {
    renderSparkline();
    expect(
      screen.getByRole("img", {
        name: "Revenue, Germany, Jan 2026 to Mar 2026. Feb 2026: $3.00M. Low $1.00M in Jan 2026, high $3.00M in Feb 2026.",
      }),
    ).toBeVisible();
  });

  it("marks the selected month on the line and says its value in text", () => {
    const { container } = renderSparkline();
    expect(container.querySelectorAll("svg circle")).toHaveLength(1);
    expect(screen.getByText("Feb 2026: $3.00M")).toBeVisible();
  });

  it("draws the line through every value and puts the marker on the selected one", () => {
    const { container } = renderSparkline();
    const points = sparklinePoints(series.map(({ value }) => value));
    expect(container.querySelector("svg path")).toHaveAttribute(
      "d",
      linePath(points),
    );
    const marker = container.querySelector("svg circle");
    expect(marker).toHaveAttribute("cx", String(points[1]?.x));
    expect(marker).toHaveAttribute("cy", String(points[1]?.y));
  });

  it("has no marker or value line when the selected month isn't in the series", () => {
    const { container } = render(
      <Sparkline label="Revenue" series={series} selected="2025-01" />,
    );
    expect(container.querySelector("svg circle")).toBeNull();
    expect(screen.queryByText(/Jan 2025/)).toBeNull();
  });

  it("says there is no data for an empty series", () => {
    render(<Sparkline label="Revenue" series={[]} selected="2026-01" />);
    expect(
      screen.getByRole("img", { name: "Revenue: no data." }),
    ).toBeInTheDocument();
  });

  it("mounts the table only while it is open", async () => {
    renderSparkline();
    const button = screen.getByRole("button", { name: "View as table" });
    expect(screen.queryByRole("table")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");

    await userEvent.click(button);
    const table = screen.getByRole("table", { name: "Revenue, Germany" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", table.id);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Month", "Revenue"]);
    expect(within(table).getAllByRole("row")).toHaveLength(series.length + 1);

    await userEvent.click(button);
    expect(screen.queryByRole("table")).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");
  });

  it("marks the selected month in the table in text", async () => {
    renderSparkline();
    await userEvent.click(
      screen.getByRole("button", { name: "View as table" }),
    );
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[1]).toHaveTextContent("Feb 2026");
    expect(rows[1]).toHaveTextContent("Selected");
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    expect(rows[0]).not.toHaveTextContent("Selected");
  });
});
