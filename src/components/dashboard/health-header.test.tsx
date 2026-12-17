import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import {
  formatChange,
  formatCompact,
  formatPercent,
  formatRevenue,
} from "@/lib/format";
import type { Mode } from "@/lib/search-params";
import { DatasetSchema, type Dataset } from "@/lib/schemas/dataset";
import { marketsByStatus, totals, trend, type Node } from "@/lib/selectors";
import { HealthHeader } from "./health-header";
// Loaded up front, so the first wait for the lazy drawing isn’t spent importing it.
import "@/components/charts/revenue-chart-plot";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
const hrefFor = (node: Node) => `#${JSON.stringify(node)}`;

type Options = { mode?: Mode; period?: string; ds?: Dataset };
function renderHeader(node: Node = {}, options: Options = {}) {
  const { mode = "executive", period = latestPeriod, ds = dataset } = options;
  return render(
    <HealthHeader
      dataset={ds}
      node={node}
      period={period}
      mode={mode}
      hrefFor={hrefFor}
      onSelectPeriod={() => {}}
    />,
  );
}

/** The tile whose label is `label`. */
const tile = (label: string) => {
  const element = screen
    .getAllByText(label, { exact: true })
    .find((el) => el.tagName === "P")?.parentElement;
  if (!element) throw new Error(`no tile ${label}`);
  return element;
};

const withStatuses = (
  map: (status: string) => "on_track" | "at_risk" | "off_track",
): Dataset => ({
  ...dataset,
  markets: dataset.markets.map((m) => ({
    ...m,
    kpis: { ...m.kpis, status: map(m.kpis.status) },
  })),
});

describe("HealthHeader in Executive", () => {
  it("shows revenue with its YoY, and the attainment against forecast", () => {
    renderHeader();
    const at = totals(dataset, {}, latestPeriod);
    if (!at) throw new Error("no totals");
    expect(tile("Revenue")).toHaveTextContent(formatRevenue(at.actual));
    expect(tile("Revenue")).toHaveTextContent(`YoY ${formatChange(at.yoyPct)}`);
    expect(tile("Vs forecast")).toHaveTextContent(
      formatPercent(at.attainmentPct ?? 0),
    );
  });

  it("counts the markets needing attention for the portfolio", () => {
    renderHeader();
    expect(tile("Markets needing attention")).toHaveTextContent("6 of 13");
    expect(tile("Markets needing attention")).toHaveTextContent(
      "4 at risk, 2 off track",
    );
  });

  it("follows the region", () => {
    renderHeader({ regionId: "eu" });
    const groups = marketsByStatus(dataset, { regionId: "eu" });
    const total =
      groups.on_track.length + groups.at_risk.length + groups.off_track.length;
    const needing = groups.at_risk.length + groups.off_track.length;
    expect(tile("Markets needing attention")).toHaveTextContent(
      `${needing} of ${total}`,
    );
  });

  it("reads All on track when none needs attention", () => {
    renderHeader({}, { ds: withStatuses(() => "on_track") });
    expect(tile("Markets needing attention")).toHaveTextContent("0 of 13");
    expect(tile("Markets needing attention")).toHaveTextContent("All on track");
  });

  it("omits a zero part", () => {
    renderHeader({}, { ds: withStatuses(() => "at_risk") });
    expect(tile("Markets needing attention")).toHaveTextContent("13 of 13");
    expect(tile("Markets needing attention")).toHaveTextContent("13 at risk");
    expect(tile("Markets needing attention")).not.toHaveTextContent(
      "off track",
    );
  });

  it("puts a single market's status in the Revenue tile and has no attention tile", () => {
    renderHeader({ marketId: "de" });
    expect(screen.queryByText("Markets needing attention")).toBeNull();
    const status = dataset.markets.find((m) => m.id === "de")?.kpis.status;
    expect(status).toBe("off_track");
    expect(within(tile("Revenue")).getByText("Off track")).toBeVisible();
  });

  it.each([
    ["another month", { period: "2026-03" }, {}],
    ["a product", {}, { productId: "veltrix" }],
  ])("has no attention tile and no status for %s", (_name, options, node) => {
    renderHeader({ marketId: "de", ...node }, options);
    renderHeader(node, options);
    expect(screen.queryByText("Markets needing attention")).toBeNull();
    expect(screen.queryByText("At risk")).toBeNull();
    expect(screen.queryByText("Off track")).toBeNull();
  });

  it("has no Analyst tiles", () => {
    renderHeader();
    for (const label of ["MoM", "Units", "Forecast", "Prior year"]) {
      expect(screen.queryByText(label, { exact: true })).toBeNull();
    }
  });

  it("includes the chart and the movers", () => {
    renderHeader();
    expect(
      screen.getByRole("group", { name: /^Revenue, Portfolio/ }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Biggest risers" }),
    ).toBeVisible();
  });

  it("has no movers for a single market", () => {
    renderHeader({ marketId: "de" });
    expect(
      screen.queryByRole("heading", { name: "Biggest risers" }),
    ).toBeNull();
  });
});

describe("HealthHeader follows the node and month", () => {
  it("shows Germany's own figures for March", () => {
    renderHeader({ marketId: "de" }, { period: "2026-03" });
    expect(tile("Revenue")).toHaveTextContent("$1.21M");
    expect(tile("Revenue")).toHaveTextContent("YoY −31.0%");
  });

  it("charts Germany's own trend with March selected and its dip named", async () => {
    renderHeader({ marketId: "de" }, { period: "2026-03" });
    const march = await screen.findByRole("button", {
      name: /^Mar 2026: actual \$1\.21M, .*Germany: Revenue fell 27%/,
    });
    expect(march).toHaveAttribute("aria-current", "true");
    const values = trend(dataset, { marketId: "de" }).map((p) => p.actual);
    const name = screen
      .getByRole("group", { name: /^Revenue, Germany/ })
      .getAttribute("aria-label");
    expect(name).toContain(`low ${formatRevenue(Math.min(...values))} in`);
    expect(name).toContain(`high ${formatRevenue(Math.max(...values))} in`);
  });

  it("notes no anomaly on a product", () => {
    renderHeader({ marketId: "de", productId: "veltrix" });
    expect(screen.queryByRole("list", { name: "Anomalies" })).toBeNull();
  });
});

describe("HealthHeader in Analyst", () => {
  it("adds MoM, Units, Forecast and Prior year to what Executive shows", () => {
    renderHeader({}, { mode: "analyst" });
    const at = totals(dataset, {}, latestPeriod);
    if (!at) throw new Error("no totals");
    expect(tile("MoM")).toHaveTextContent(formatChange(at.momPct));
    expect(tile("Units")).toHaveTextContent(formatCompact(at.units));
    expect(tile("Forecast")).toHaveTextContent(formatRevenue(at.forecast));
    expect(tile("Prior year")).toHaveTextContent(formatRevenue(at.priorYear));
    expect(tile("Markets needing attention")).toHaveTextContent("6 of 13");
    expect(tile("Revenue")).toHaveTextContent(formatRevenue(at.actual));
  });

  it("shows the movers as tables", () => {
    renderHeader({}, { mode: "analyst" });
    expect(screen.getByRole("table", { name: "Biggest risers" })).toBeVisible();
  });
});
