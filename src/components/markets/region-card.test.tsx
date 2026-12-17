import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RegionCard, type RegionCardMarket } from "./region-card";

const markets: RegionCardMarket[] = [
  {
    id: "de",
    name: "Germany",
    href: "",
    revenue: 1676586,
    growthPct: -9.7,
    status: "at_risk",
  },
  {
    id: "es",
    name: "Spain",
    href: "",
    revenue: 764563,
    growthPct: -4.6,
    status: "off_track",
  },
  {
    id: "fr",
    name: "France",
    href: "",
    revenue: 1200000,
    growthPct: 10,
    status: "on_track",
  },
];

describe("RegionCard", () => {
  it("has a table named by the card heading, with market, status, revenue and growth columns", () => {
    render(
      <RegionCard
        region={{ id: "eu", name: "Europe" }}
        markets={markets}
        showStatus
      />,
    );
    const table = screen.getByRole("table", { name: "Europe" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Market", "Status", "Revenue", "Growth"]);
  });

  it("shows a row per market in the given order, with the status exactly as given", () => {
    render(
      <RegionCard
        region={{ id: "eu", name: "Europe" }}
        markets={markets}
        showStatus
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Europe" }))
      .getAllByRole("row")
      .slice(1);
    expect(rows).toHaveLength(3);
    const cells = rows.map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    );
    expect(cells).toEqual([
      ["At risk", "$1.68M", "\u22129.7%"],
      ["Off track", "$0.76M", "\u22124.6%"],
      ["On track", "$1.20M", "+10.0%"],
    ]);
    const first = rows[0];
    expect(first && within(first).getByRole("rowheader")).toHaveTextContent(
      "Germany",
    );
  });
});
