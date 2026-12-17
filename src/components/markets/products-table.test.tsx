import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { formatChange, formatCurrency, formatPercent } from "@/lib/format";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { totals, type Node } from "@/lib/selectors";
import { ProductsTable } from "./products-table";

const dataset = DatasetSchema.parse(data);
const hrefFor = (node: Node) => `#${JSON.stringify(node)}`;

const renderTable = (period: string, selectedProductId?: string) =>
  render(
    <ProductsTable
      dataset={dataset}
      marketId="de"
      period={period}
      selectedProductId={selectedProductId}
      hrefFor={hrefFor}
    />,
  );

const rowOf = (name: string) => {
  const row = screen.getByRole("link", { name }).closest("tr");
  if (!row) throw new Error("no row");
  return row;
};

describe("ProductsTable", () => {
  it("has the columns Product, Revenue, MoM, YoY and Vs forecast", () => {
    renderTable("2026-03");
    const table = screen.getByRole("table", { name: "Products in Germany" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Product", "Revenue", "MoM", "YoY", "Vs forecast"]);
  });

  it("shows a row per product with its figures for the selected month", () => {
    renderTable("2026-03");
    const first = dataset.products[0];
    if (!first) throw new Error("no products");
    const at = totals(
      dataset,
      { marketId: "de", productId: first.id },
      "2026-03",
    );
    if (!at) throw new Error("no totals");
    const cells = within(rowOf(first.name))
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cells).toEqual([
      formatCurrency(at.actual),
      formatChange(at.momPct),
      formatChange(at.yoyPct),
      at.attainmentPct === null ? "–" : formatPercent(at.attainmentPct),
    ]);
    expect(screen.getAllByRole("row")).toHaveLength(
      dataset.products.length + 1,
    );
  });

  it("shows exact revenue, so a small product keeps its precision", () => {
    render(
      <ProductsTable
        dataset={dataset}
        marketId="es"
        period={dataset.meta.latestPeriod}
        hrefFor={hrefFor}
      />,
    );
    expect(screen.getByRole("cell", { name: "$65,378" })).toBeVisible();
  });

  it("links each product to its view in this market", () => {
    renderTable("2026-03");
    for (const product of dataset.products) {
      expect(screen.getByRole("link", { name: product.name })).toHaveAttribute(
        "href",
        hrefFor({ marketId: "de", productId: product.id }),
      );
    }
  });

  it("marks the selected product as current in text and ARIA, without a link", () => {
    renderTable("2026-03", "veltrix");
    expect(screen.queryByRole("link", { name: "Veltrix" })).toBeNull();
    const row = screen
      .getByRole("rowheader", { name: /Veltrix/ })
      .closest("tr");
    expect(row).toHaveAttribute("aria-current", "true");
    expect(row).toHaveTextContent("Current");
    const others = dataset.products.filter((p) => p.id !== "veltrix");
    expect(others.length).toBeGreaterThan(0);
    for (const product of others) {
      expect(screen.getByRole("link", { name: product.name })).toBeVisible();
    }
  });

  it("shows a dash for a change that can't be computed", () => {
    renderTable(dataset.meta.periods[0] ?? "");
    const first = dataset.products[0];
    if (!first) throw new Error("no products");
    const cells = within(rowOf(first.name)).getAllByRole("cell");
    expect(cells[1]).toHaveTextContent("–");
  });
});
