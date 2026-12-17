import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { formatRevenue, formatSignedPercent } from "@/lib/format";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { MarketsOverview } from "./markets-overview";

const dataset = DatasetSchema.parse(data);

function renderOverview() {
  return render(
    <MarketsOverview
      dataset={dataset}
      period={dataset.meta.latestPeriod}
      node={{}}
      hrefFor={() => ""}
    />,
  );
}

describe("MarketsOverview", () => {
  it("shows 4 regions and 13 markets", () => {
    renderOverview();
    expect(screen.getAllByRole("table")).toHaveLength(4);
    expect(screen.getAllByRole("rowheader")).toHaveLength(13);
  });

  it("says once that growth is year on year for the latest period", () => {
    renderOverview();
    expect(screen.getAllByText(/year on year/i)).toHaveLength(1);
    expect(screen.getByText(/May 2026/)).toBeVisible();
  });

  it("matches data.json for every market, under its own region", () => {
    renderOverview();
    for (const market of data.markets) {
      const region = data.regions.find((r) => r.id === market.regionId);
      const table = screen.getByRole("table", { name: region?.name });
      const row = within(table)
        .getByRole("rowheader", { name: market.name })
        .closest("tr");
      expect(row).not.toBeNull();
      if (!row) continue;
      expect(
        within(row).getByText(formatRevenue(market.kpis.revenue)),
      ).toBeVisible();
      expect(
        within(row).getByText(formatSignedPercent(market.kpis.growthPct)),
      ).toBeVisible();
    }
  });

  it("shows Spain as Off track, as the data says, despite 104.5% attainment", () => {
    renderOverview();
    const row = screen.getByRole("rowheader", { name: "Spain" }).closest("tr");
    expect(row && within(row).getByText("Off track")).toBeVisible();
  });
});
