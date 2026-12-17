import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { Metric, Node } from "@/lib/selectors";
import { MarketMap } from "./market-map";
// Loaded up front, so the first wait for the lazy map isn’t spent importing it.
import "@/components/charts/market-map-panels";

const hrefFor = (node: Node) =>
  `?${new URLSearchParams(Object.entries(node).filter(([, v]) => v)).toString()}`;

function renderMap(
  props: Partial<Parameters<typeof MarketMap>[0]> & { kpi?: Metric } = {},
) {
  const onSelectKpi = vi.fn();
  render(
    <MarketMap
      dataset={dataset}
      node={{}}
      period={dataset.meta.latestPeriod}
      kpi="revenue"
      hrefFor={hrefFor}
      onSelectKpi={onSelectKpi}
      {...props}
    />,
  );
  return { onSelectKpi };
}

describe("MarketMap card", () => {
  it("is a level 3 card titled Markets map", () => {
    renderMap();
    expect(
      screen.getByRole("heading", { level: 3, name: "Markets map" }),
    ).toBeVisible();
  });
});

describe("MarketMap drilling", () => {
  it("keeps the drawing when a region is opened, instead of loading it again", async () => {
    const map = (node: Node) => (
      <MarketMap
        dataset={dataset}
        node={node}
        period={dataset.meta.latestPeriod}
        kpi="revenue"
        hrefFor={hrefFor}
        onSelectKpi={() => {}}
      />
    );
    const { rerender } = render(map({}));
    await screen.findAllByRole("link", { name: /Germany/ });
    rerender(map({ regionId: "eu" }));
    expect(screen.queryByText("Loading map…")).not.toBeInTheDocument();
  });
});

describe("MarketMap colour control", () => {
  it("shows the chosen kpi under a visible legend", () => {
    renderMap({ kpi: "yoy" });
    const group = screen.getByRole("group", { name: "Colour by" });
    expect(within(group).getByRole("radio", { name: "YoY" })).toBeChecked();
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    expect(within(group).getByText("Colour by")).not.toHaveClass("sr-only");
  });

  it("reports another choice", async () => {
    const { onSelectKpi } = renderMap();
    await userEvent.setup().click(screen.getByRole("radio", { name: "MoM" }));
    expect(onSelectKpi).toHaveBeenCalledWith("mom");
  });
});

describe("MarketMap legend", () => {
  const key = () => screen.getByRole("list", { name: "Colour key" });
  const labels = () =>
    within(key())
      .getAllByRole("listitem")
      .map((item) => item.textContent);

  it("lists one range for each of the five revenue steps", () => {
    renderMap();
    expect(labels()).toHaveLength(5);
    expect(labels()[0]).toMatch(/ to under /);
  });

  it("lists the seven steps of a change", () => {
    renderMap({ kpi: "yoy" });
    expect(labels()).toHaveLength(7);
    expect(labels()[0]).toBe("Below −10%");
  });

  it("outlines each swatch and colours it by its step", () => {
    renderMap({ kpi: "yoy" });
    const swatches = key().querySelectorAll("[data-step]");
    expect(swatches).toHaveLength(7);
    for (const swatch of swatches) {
      expect(swatch).toHaveClass("border-data-outline");
    }
    expect(swatches[0]).toHaveClass("bg-div-1");
    expect(swatches[6]).toHaveClass("bg-div-7");
  });

  it("uses the sequential colours for revenue", () => {
    renderMap();
    expect(key().querySelector("[data-step='5']")).toHaveClass("bg-seq-5");
  });

  it("adds No data only when a market has no value that month", () => {
    const first = dataset.meta.periods[0] ?? "";
    renderMap({ kpi: "mom", period: first });
    expect(labels().at(-1)).toBe("No data");
    expect(labels()).toHaveLength(8);
  });

  it("leaves No data out when every market has a value", () => {
    renderMap({ kpi: "mom" });
    expect(labels()).not.toContain("No data");
  });
});

describe("MarketMap status key", () => {
  const key = () => screen.queryByRole("list", { name: "Status key" });

  it("names the three status icons for the latest month", () => {
    renderMap();
    expect(
      within(key() as HTMLElement)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["On track", "At risk", "Off track"]);
  });

  it("is left out where status means nothing", () => {
    renderMap({ period: dataset.meta.periods[0] ?? "" });
    expect(key()).toBeNull();
  });

  it("is left out for one product", () => {
    renderMap({ node: { productId: dataset.products[0]?.id } });
    expect(key()).toBeNull();
  });
});

describe("MarketMap table", () => {
  const open = async () => {
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View map as table" }));
    return screen.getByRole("table", { name: "Revenue by market, Mar 2026" });
  };

  it("opens from a button and is named by kpi and month", async () => {
    renderMap({ period: "2026-03" });
    expect(screen.queryByRole("table")).toBeNull();
    await open();
  });

  it("lists market, region, the figure and the status", async () => {
    renderMap();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View map as table" }));
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Market", "Region", "Revenue", "Status"]);
    const row = within(table).getByRole("row", { name: /Germany/ });
    expect(within(row).getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      "?marketId=de",
    );
    expect(within(row).getByText("Europe")).toBeVisible();
    expect(within(row).getByText("Off track")).toBeVisible();
    expect(within(table).getAllByRole("row")).toHaveLength(14);
  });

  it("keeps the product in each link and drops the status column for it", async () => {
    const productId = dataset.products[0]?.id ?? "";
    renderMap({ node: { productId } });
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View map as table" }));
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("link", { name: "Germany" }),
    ).toHaveAttribute("href", `?marketId=de&productId=${productId}`);
    expect(
      within(table).queryByRole("columnheader", { name: "Status" }),
    ).toBeNull();
  });

  it("shows a dash where there is no value", async () => {
    renderMap({ kpi: "mom", period: dataset.meta.periods[0] ?? "" });
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View map as table" }));
    const row = screen.getByRole("row", { name: /Germany/ });
    expect(within(row).getByText("–")).toBeVisible();
  });
});

describe("MarketMap table without a value", () => {
  it("says No data to a screen reader, not only a dash", async () => {
    renderMap({ kpi: "mom", period: dataset.meta.periods[0] ?? "" });
    await userEvent.click(
      screen.getByRole("button", { name: "View map as table" }),
    );
    expect(screen.getAllByRole("cell", { name: "No data" })).toHaveLength(13);
  });
});

describe("MarketMap caption", () => {
  it("hints at how to use the map until a market is active", () => {
    renderMap();
    expect(screen.getByTestId("map-caption")).toHaveTextContent(
      "Point at a market, or use the arrow keys, to see its figures.",
    );
  });

  it("is not a live region", () => {
    renderMap();
    expect(screen.getByTestId("map-caption")).not.toHaveAttribute("aria-live");
    expect(screen.getByTestId("map-caption")).not.toHaveAttribute("role");
  });
});

describe("MarketMap panels", () => {
  it("loads the world and the Europe inset for the portfolio", async () => {
    renderMap();
    expect(await screen.findByRole("list", { name: "World" })).toBeVisible();
    expect(
      screen.getByRole("list", { name: "Europe, enlarged" }),
    ).toBeVisible();
  });

  it("loads a single panel for a region", async () => {
    renderMap({ node: { regionId: "eu" } });
    expect(await screen.findByRole("list", { name: "Markets" })).toBeVisible();
    expect(screen.queryByRole("list", { name: "World" })).toBeNull();
  });

  it("fills the caption from the market in focus or under the pointer, and clears it", async () => {
    const user = userEvent.setup();
    renderMap();
    const japan = await screen.findByRole("link", { name: /^Japan/ });
    await user.hover(japan);
    expect(screen.getByTestId("map-caption")).toHaveTextContent(
      `${japan.getAttribute("aria-label")}.`,
    );
    await user.unhover(japan);
    expect(screen.getByTestId("map-caption")).toHaveTextContent(
      "Point at a market",
    );
  });

  it("keeps the same height for the hint and for a market's figures", async () => {
    renderMap();
    expect(screen.getByTestId("map-caption")).toHaveClass("min-h-10");
  });
});
