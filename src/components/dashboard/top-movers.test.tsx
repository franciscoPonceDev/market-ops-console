import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { formatChange } from "@/lib/format";
import type { Mode } from "@/lib/search-params";
import { DatasetSchema, type Dataset } from "@/lib/schemas/dataset";
import { topMovers, totals, type Node } from "@/lib/selectors";
import { TopMovers } from "./top-movers";

const dataset = DatasetSchema.parse(data);
const { latestPeriod, periods } = dataset.meta;
const hrefFor = (node: Node) => `#${JSON.stringify(node)}`;

function renderMovers(
  node: Node = {},
  { mode = "executive", period = latestPeriod, ds = dataset } = {} as {
    mode?: Mode;
    period?: string;
    ds?: Dataset;
  },
) {
  return render(
    <TopMovers
      dataset={ds}
      node={node}
      period={period}
      mode={mode}
      hrefFor={hrefFor}
    />,
  );
}

// Every market rose in the latest month, so the full lists come from a month with both sides.
const BOTH_SIDES = "2026-03";
const expected = (node: Node, count: number) =>
  topMovers(dataset, { node, period: BOTH_SIDES, metric: "mom", count });

describe("TopMovers in Executive", () => {
  it("lists the top 3 risers and fallers as links with their signed change", () => {
    renderMovers({}, { period: BOTH_SIDES });
    const { gainers, losers } = expected({}, 3);
    for (const [title, movers] of [
      ["Biggest risers", gainers],
      ["Biggest fallers", losers],
    ] as const) {
      expect(
        screen.getByRole("heading", { level: 3, name: title }),
      ).toBeVisible();
      const list = screen.getByRole("list", { name: title });
      const items = within(list).getAllByRole("listitem");
      expect(items).toHaveLength(3);
      movers.forEach(({ market, value }, index) => {
        const item = items[index];
        if (!item) throw new Error("missing item");
        expect(
          within(item).getByRole("link", { name: market.name }),
        ).toHaveAttribute("href", hrefFor({ marketId: market.id }));
        expect(item).toHaveTextContent(formatChange(value));
      });
    }
  });

  it("says none for fallers in the latest month, when every market rose", () => {
    renderMovers();
    expect(screen.getByRole("list", { name: "Biggest risers" })).toBeVisible();
    expect(screen.queryByRole("list", { name: "Biggest fallers" })).toBeNull();
    expect(screen.getByText("None this month")).toBeVisible();
  });

  it("keeps a selected product in the links", () => {
    renderMovers({ productId: "veltrix" });
    const [first] = topMovers(dataset, {
      node: { productId: "veltrix" },
      period: latestPeriod,
      metric: "mom",
      count: 3,
    }).gainers;
    if (!first) throw new Error("no riser");
    expect(
      screen.getByRole("link", { name: first.market.name }),
    ).toHaveAttribute(
      "href",
      hrefFor({ marketId: first.market.id, productId: "veltrix" }),
    );
  });

  it("states once that changes are month on month", () => {
    renderMovers();
    expect(screen.getAllByText(/month on month/i)).toHaveLength(1);
  });

  it("says so for a side with nothing on it", () => {
    const rising: Dataset = {
      ...dataset,
      series: dataset.series.map((row) => ({
        ...row,
        actual: (periods.indexOf(row.period) + 1) * 1000,
      })),
    };
    renderMovers({}, { ds: rising });
    expect(screen.getByRole("list", { name: "Biggest risers" })).toBeVisible();
    expect(screen.queryByRole("list", { name: "Biggest fallers" })).toBeNull();
    expect(screen.getByText("None this month")).toBeVisible();
  });

  it("replaces the movers in the first month", () => {
    renderMovers({}, { period: periods[0] });
    expect(screen.getByText("No earlier month to compare")).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "Biggest risers" }),
    ).toBeNull();
  });

  it("shows nothing for a single market", () => {
    const { container } = renderMovers({ marketId: "de" });
    expect(container).toBeEmptyDOMElement();
  });
});

describe("TopMovers in Analyst", () => {
  it("shows a table per direction with 5 rows of Market, MoM and YoY", () => {
    renderMovers({}, { mode: "analyst", period: BOTH_SIDES });
    const { gainers, losers } = expected({}, 5);
    expect([gainers.length, losers.length]).toContain(5);
    for (const [title, movers] of [
      ["Biggest risers", gainers],
      ["Biggest fallers", losers],
    ] as const) {
      const table = screen.getByRole("table", { name: title });
      expect(
        within(table)
          .getAllByRole("columnheader")
          .map((h) => h.textContent),
      ).toEqual(["Market", "MoM", "YoY"]);
      const rows = within(table).getAllByRole("row").slice(1);
      expect(rows).toHaveLength(movers.length);
      expect(rows.length).toBeLessThanOrEqual(5);
      movers.forEach(({ market, value }, index) => {
        const row = rows[index];
        if (!row) throw new Error("missing row");
        const yoy = totals(
          dataset,
          { marketId: market.id },
          BOTH_SIDES,
        )?.yoyPct;
        expect(
          within(row).getByRole("link", { name: market.name }),
        ).toBeVisible();
        expect(
          within(row)
            .getAllByRole("cell")
            .map((c) => c.textContent),
        ).toEqual([formatChange(value), formatChange(yoy ?? null)]);
      });
    }
  });

  it("still replaces the movers in the first month", () => {
    renderMovers({}, { mode: "analyst", period: periods[0] });
    expect(screen.getByText("No earlier month to compare")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("TopMovers follows the region and product", () => {
  it.each([
    ["a region", { regionId: "eu" }],
    ["a product", { productId: "veltrix" }],
    ["a product in a region", { regionId: "eu", productId: "veltrix" }],
  ] as const)("ranks only %s, with its own MoM and YoY", (_name, node) => {
    renderMovers(node, { mode: "analyst", period: BOTH_SIDES });
    const { gainers, losers } = expected(node, 5);
    const all = [...gainers, ...losers];
    expect(all.length).toBeGreaterThan(0);
    const rows = screen.getAllByRole("row").flatMap((row) => {
      const cells = within(row).queryAllByRole("cell");
      const link = within(row).queryByRole("link");
      return link
        ? [[link.textContent, ...cells.map((c) => c.textContent)]]
        : [];
    });
    expect(rows).toEqual(
      all.map(({ market, value }) => [
        market.name,
        formatChange(value),
        formatChange(
          totals(
            dataset,
            {
              marketId: market.id,
              productId: "productId" in node ? node.productId : undefined,
            },
            BOTH_SIDES,
          )?.yoyPct ?? null,
        ),
      ]),
    );
  });
});
