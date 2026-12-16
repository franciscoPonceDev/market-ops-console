import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RegionCard, type RegionCardMarket } from "./region-card";

const markets: RegionCardMarket[] = [
  {
    id: "de",
    name: "Germany",
    href: "?market=de&period=2026-05",
    revenue: 1676586,
    growthPct: -9.7,
    status: "at_risk",
  },
  {
    id: "es",
    name: "Spain",
    href: "?market=es&period=2026-05",
    revenue: null,
    growthPct: null,
    status: "off_track",
  },
];
const region = { id: "eu", name: "Europe" };

describe("RegionCard links", () => {
  it("makes the card heading a level 3 link to the region", () => {
    render(
      <RegionCard
        region={region}
        href="?region=eu&period=2026-05"
        markets={markets}
        showStatus
      />,
    );
    const heading = screen.getByRole("heading", { level: 3, name: "Europe" });
    expect(
      within(heading).getByRole("link", { name: "Europe" }),
    ).toHaveAttribute("href", "?region=eu&period=2026-05");
    expect(screen.getByRole("table", { name: "Europe" })).toBeVisible();
  });

  it("leaves the heading plain when there is no href", () => {
    render(<RegionCard region={region} markets={markets} showStatus />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Europe" }),
    ).toBeVisible();
    expect(screen.queryByRole("link", { name: "Europe" })).toBeNull();
  });

  it("links each market name to its view", () => {
    render(<RegionCard region={region} markets={markets} showStatus />);
    expect(screen.getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      "?market=de&period=2026-05",
    );
    expect(screen.getByRole("link", { name: "Spain" })).toHaveAttribute(
      "href",
      "?market=es&period=2026-05",
    );
  });

  it("drops the status column when a status doesn't apply", () => {
    render(<RegionCard region={region} markets={markets} showStatus={false} />);
    const table = screen.getByRole("table", { name: "Europe" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Market", "Revenue", "Growth"]);
    expect(within(table).queryByText("At risk")).toBeNull();
  });

  it("shows a dash for a figure that can't be computed", () => {
    render(<RegionCard region={region} markets={markets} showStatus />);
    const row = screen.getByRole("link", { name: "Spain" }).closest("tr");
    const cells = row && within(row).getAllByRole("cell");
    expect(cells?.map((c) => c.textContent)).toEqual(["Off track", "–", "–"]);
  });
});
