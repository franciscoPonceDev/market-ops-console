import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { formatChange, formatRevenue } from "@/lib/format";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { totals, type Node } from "@/lib/selectors";
import { MarketsOverview } from "./markets-overview";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
const hrefFor = (node: Node) => `#${JSON.stringify(node)}`;

const renderOverview = (period = latestPeriod, node: Node = {}) =>
  render(
    <MarketsOverview
      dataset={dataset}
      period={period}
      node={node}
      hrefFor={hrefFor}
    />,
  );

function rowOf(market: string) {
  const row = screen.getByRole("rowheader", { name: market }).closest("tr");
  if (!row) throw new Error("no row");
  return row;
}

describe("MarketsOverview figures", () => {
  it("computes revenue and YoY for the selected month, not from kpis", () => {
    renderOverview("2026-03");
    const at = totals(dataset, { marketId: "de" }, "2026-03");
    if (!at) throw new Error("no totals");
    const row = rowOf("Germany");
    expect(within(row).getByText("$1.21M")).toBeVisible();
    expect(within(row).getByText(formatChange(at.yoyPct))).toBeVisible();
    expect(
      within(row).queryByText(
        formatRevenue(dataset.markets[0]?.kpis.revenue ?? 0),
      ),
    ).toBeNull();
  });

  it("filters the figures by product", () => {
    renderOverview(latestPeriod, { productId: "veltrix" });
    const at = totals(
      dataset,
      { marketId: "de", productId: "veltrix" },
      latestPeriod,
    );
    if (!at) throw new Error("no totals");
    const row = rowOf("Germany");
    expect(within(row).getByText(formatRevenue(at.actual))).toBeVisible();
    expect(within(row).getByText(formatChange(at.yoyPct))).toBeVisible();
  });
});

describe("MarketsOverview status", () => {
  it("shows the status column and no note for whole markets at the latest month", () => {
    renderOverview();
    expect(
      screen.getAllByRole("columnheader", { name: "Status" }),
    ).toHaveLength(4);
    expect(screen.queryByText(/Status is only available/)).toBeNull();
  });

  it.each([
    ["another month", "2026-03", {}],
    ["a product", latestPeriod, { productId: "veltrix" }],
  ])("drops the column and says why for %s", (_name, period, node) => {
    renderOverview(period, node);
    expect(screen.queryByRole("columnheader", { name: "Status" })).toBeNull();
    expect(
      screen.getByText(
        "Status is only available for whole markets in May 2026.",
      ),
    ).toBeVisible();
  });
});

describe("MarketsOverview drilling", () => {
  it("links region headings and market names", () => {
    renderOverview();
    expect(screen.getByRole("link", { name: "Europe" })).toHaveAttribute(
      "href",
      hrefFor({ regionId: "eu" }),
    );
    expect(screen.getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      hrefFor({ marketId: "de" }),
    );
  });

  it("keeps the selected product when drilling", () => {
    renderOverview(latestPeriod, { productId: "veltrix" });
    expect(screen.getByRole("link", { name: "Europe" })).toHaveAttribute(
      "href",
      hrefFor({ regionId: "eu", productId: "veltrix" }),
    );
    expect(screen.getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      hrefFor({ marketId: "de", productId: "veltrix" }),
    );
  });

  it("shows only its own card for a region, without a self-link", () => {
    renderOverview(latestPeriod, { regionId: "eu" });
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("table", { name: "Europe" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Europe" })).toBeNull();
    expect(screen.getByRole("link", { name: "Germany" })).toBeVisible();
  });

  it("filters a region view by product", () => {
    renderOverview(latestPeriod, { regionId: "eu", productId: "veltrix" });
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      hrefFor({ marketId: "de", productId: "veltrix" }),
    );
  });
});
