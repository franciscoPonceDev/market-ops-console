import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { forecastGap } from "@/lib/forecast-gap";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { totals } from "@/lib/selectors";
import { HealthHeader } from "./health-header";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

function renderHeader(risks?: React.ReactNode) {
  return render(
    <HealthHeader
      dataset={dataset}
      node={{}}
      period={latestPeriod}
      mode="executive"
      hrefFor={() => "#"}
      onSelectPeriod={() => {}}
      risks={risks}
    />,
  );
}

describe("HealthHeader forecast gap", () => {
  it("shows the gap under Vs forecast", () => {
    renderHeader();
    const at = totals(dataset, {}, latestPeriod);
    if (!at) throw new Error("no totals");
    const gap = forecastGap(at.actual, at.forecast, at.attainmentPct);
    expect(gap).not.toBeNull();
    const tile = screen.getByText("Vs forecast", { exact: true }).parentElement;
    expect(tile).toHaveTextContent(gap ?? "");
  });

  it("renders the slot between the key figures and the chart", () => {
    renderHeader(<p>slot content</p>);
    const slot = screen.getByText("slot content");
    const figures = screen.getByText("Vs forecast", { exact: true });
    const chart = screen.getByRole("button", { name: "View as table" });
    expect(
      figures.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      slot.compareDocumentPosition(chart) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
