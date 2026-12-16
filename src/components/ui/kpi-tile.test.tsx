import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KpiTile } from "./kpi-tile";

describe("KpiTile", () => {
  it("shows label, value, change and status", () => {
    render(
      <KpiTile
        label="Revenue"
        value="$1.68M"
        change="+10.0%"
        status="on_track"
      />,
    );
    expect(screen.getByText("Revenue")).toBeVisible();
    expect(screen.getByText("$1.68M")).toBeVisible();
    expect(screen.getByText("+10.0%")).toBeVisible();
    expect(screen.getByText("On track")).toBeVisible();
  });

  it("omits change and status when not given", () => {
    render(<KpiTile label="Revenue" value="$1.68M" />);
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/track|risk|Unknown/)).not.toBeInTheDocument();
  });

  it("shows the given status whatever the change value says", () => {
    render(
      <KpiTile
        label="Revenue"
        value="$0.76M"
        change="+4.0%"
        status="off_track"
      />,
    );
    expect(screen.getByText("Off track")).toBeVisible();
    expect(screen.queryByText("On track")).not.toBeInTheDocument();
  });
});
