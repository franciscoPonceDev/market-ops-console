import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { formatPercent } from "@/lib/format";
import { TopRisks } from "./top-risks";

const show = (
  node: { marketId?: string; productId?: string } = {},
  period = dataset.meta.latestPeriod,
) =>
  render(
    <TopRisks
      dataset={dataset}
      node={node}
      period={period}
      hrefFor={({ marketId }) => `?market=${marketId}`}
    />,
  );

const items = () =>
  within(screen.getByRole("list", { name: "Top risks" })).getAllByRole(
    "listitem",
  );

describe("TopRisks", () => {
  it("shows each flagged market's status as text, its figures and a link", () => {
    show();
    expect(items()).toHaveLength(6);
    const germany = items().find((li) =>
      within(li).queryByRole("link", { name: "Germany" }),
    );
    expect(germany).toHaveTextContent("Off track");
    expect(germany?.querySelector("svg")).not.toBeNull();
    expect(germany).toHaveTextContent(/% of forecast/);
    expect(germany).toHaveTextContent(/year on year/);
    const market = dataset.markets.find((m) => m.id === "de");
    for (const anomaly of market?.kpis.anomalies ?? [])
      expect(germany).toHaveTextContent(anomaly.note);
    expect(
      within(germany as HTMLElement).getByRole("link", { name: "Germany" }),
    ).toHaveAttribute("href", "?market=de");
  });

  it("says when it ranks by figures, and shows no status", () => {
    show({}, "2026-03");
    expect(
      screen.getByText(/behind forecast or down year/),
    ).toBeInTheDocument();
    expect(items().length).toBeLessThanOrEqual(3);
    expect(screen.queryByText(/Off track|At risk/)).not.toBeInTheDocument();
  });

  it("says how many qualify when it lists only the lowest three", () => {
    show({ productId: "nuvora" });
    expect(items()).toHaveLength(3);
    expect(
      screen.getByText(/The 3 lowest against forecast, of 6\./),
    ).toBeInTheDocument();
  });

  it("gives no count when every market that qualifies is listed", () => {
    show({ marketId: "de", productId: "nuvora" });
    expect(items()).toHaveLength(1);
    expect(screen.queryByText(/lowest against/)).not.toBeInTheDocument();
  });

  it("says when nothing is flagged", () => {
    show({ marketId: "us" });
    expect(
      screen.getByText("No market is off track or at risk."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("formats attainment as the rest of the app does", () => {
    show({ marketId: "de" });
    const rows = dataset.series.filter(
      (r) => r.marketId === "de" && r.period === dataset.meta.latestPeriod,
    );
    const sum = (key: "actual" | "forecast") =>
      rows.reduce((total, r) => total + r[key], 0);
    expect(items()[0]).toHaveTextContent(
      formatPercent((sum("actual") / sum("forecast")) * 100),
    );
  });
});
