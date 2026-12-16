import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { HeatMetric } from "@/lib/search-params";
import type { Node } from "@/lib/selectors";
import { HeatMap } from "./heat-map";

const latest = dataset.meta.latestPeriod;
const hrefAt = (marketId: string, period: string) =>
  `?market=${marketId}&period=${period}`;

function renderHeat(
  props: Partial<Parameters<typeof HeatMap>[0]> & {
    metric?: HeatMetric;
    node?: Node;
  } = {},
) {
  const onSelectMetric = vi.fn();
  render(
    <HeatMap
      dataset={dataset}
      node={{}}
      period={latest}
      metric="mom"
      hrefAt={hrefAt}
      onSelectMetric={onSelectMetric}
      {...props}
    />,
  );
  return { onSelectMetric };
}

const key = () => screen.getByRole("list", { name: "Heat map key" });
const cell = (id: string, period: string) => {
  const link = document.querySelector<HTMLElement>(
    `[data-cell="${id} ${period}"]`,
  );
  if (!link) throw new Error("no cell");
  return link;
};

describe("HeatMap card and radios", () => {
  it("is a level 3 card with a named grid", () => {
    renderHeat({ metric: "yoy" });
    expect(
      screen.getByRole("heading", { level: 3, name: "Heat map" }),
    ).toBeVisible();
    expect(
      screen.getByRole("grid", { name: "YoY by market and month" }),
    ).toBeVisible();
  });

  it("shows the chosen metric under a visible legend, without revenue", () => {
    renderHeat({ metric: "attainment" });
    const group = screen.getByRole("group", { name: "Change shown" });
    expect(within(group).getByText("Change shown")).not.toHaveClass("sr-only");
    expect(
      within(group).getByRole("radio", { name: "Vs forecast" }),
    ).toBeChecked();
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.getAttribute("name")),
    ).toEqual(["heat-metric", "heat-metric", "heat-metric"]);
    expect(within(group).queryByRole("radio", { name: "Revenue" })).toBeNull();
  });

  it("reports another choice", async () => {
    const { onSelectMetric } = renderHeat();
    await userEvent.setup().click(screen.getByRole("radio", { name: "YoY" }));
    expect(onSelectMetric).toHaveBeenCalledWith("yoy");
  });
});

describe("HeatMap key", () => {
  it("lists each range with its mark, the blank one included", () => {
    renderHeat();
    const items = within(key()).getAllByRole("listitem");
    const swatches = items
      .map((li) => li.querySelector("[data-step]"))
      .filter((el) => el !== null);
    expect(swatches.map((s) => s.textContent)).toEqual([
      "−−−",
      "−−",
      "−",
      "",
      "+",
      "++",
      "+++",
    ]);
    expect(
      swatches.every((s) => s.getAttribute("aria-hidden") === "true"),
    ).toBe(true);
    expect(within(key()).getByText("Below −10%")).toBeVisible();
  });

  it("names no data and anomalies when they occur in view", () => {
    renderHeat();
    expect(within(key()).getByText("No data")).toBeVisible();
    expect(within(key()).getByText("Anomaly noted")).toBeVisible();
  });

  it("leaves out anomalies where there are none in view", () => {
    renderHeat({ node: { regionId: "na" } });
    expect(within(key()).queryByText("Anomaly noted")).toBeNull();
  });

  it("leaves out no data where every value is there", () => {
    renderHeat({ metric: "attainment", node: { regionId: "na" } });
    expect(within(key()).queryByText("No data")).toBeNull();
  });
});

describe("HeatMap status key", () => {
  const statusKey = () =>
    screen.queryByRole("list", { name: "Heat map status key" });

  it("explains the icons beside the market names", () => {
    renderHeat();
    expect(statusKey()).toHaveTextContent("On trackAt riskOff track");
  });

  it("is absent when there are no icons", () => {
    renderHeat({ period: "2026-03" });
    expect(statusKey()).toBeNull();
  });
});

describe("HeatMap caption", () => {
  it("prompts first, then gives the focused cell's sentence, not live", () => {
    renderHeat();
    const caption = screen.getByTestId("heat-caption");
    expect(caption).toHaveTextContent(/arrow keys/);
    expect(caption).not.toHaveAttribute("aria-live");
    expect(caption).not.toHaveAttribute("role");
    act(() => cell("de", "2026-03").focus());
    expect(caption).toHaveTextContent(
      "Germany, Mar 2026: month on month −27.2%. Revenue fell 27% versus the prior month.",
    );
    act(() => cell("de", "2026-03").blur());
    expect(caption).toHaveTextContent(/arrow keys/);
  });

  it("follows the pointer", () => {
    renderHeat();
    fireEvent.mouseEnter(cell("gb", "2026-03"));
    expect(screen.getByTestId("heat-caption")).toHaveTextContent(
      /^United Kingdom, Mar 2026/,
    );
  });
});

describe("HeatMap forecast note", () => {
  const note =
    "A forecast can fall along with revenue, so a dip may not show here.";

  it("shows only with Vs forecast", () => {
    renderHeat({ metric: "attainment" });
    expect(screen.getByText(note)).toBeVisible();
  });

  it("is absent for the other metrics", () => {
    renderHeat({ metric: "mom" });
    expect(screen.queryByText(note)).toBeNull();
  });
});

describe("HeatMap table", () => {
  async function openTable(props: Parameters<typeof renderHeat>[0] = {}) {
    renderHeat(props);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "View heat map as table" }));
    return screen.getByRole("table", { name: "MoM by month and market" });
  }

  it("has months as rows and markets as columns with the grid's figures", async () => {
    const table = await openTable();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Month", ...dataset.markets.map((m) => m.name)]);
    const march = within(table).getByRole("row", { name: /Mar 2026/ });
    expect(within(march).getAllByRole("cell")[2]).toHaveTextContent("−27.2%");
  });

  it("says no data for screen readers, notes anomalies, and marks the month", async () => {
    const table = await openTable({ period: "2026-03" });
    const first = within(table).getByRole("row", { name: /Jun 2024/ });
    expect(within(first).getAllByText("No data")[0]).toHaveClass("h-px");
    expect(within(first).getAllByText("–")[0]).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const march = within(table).getByRole("row", { name: /Mar 2026/ });
    expect(march).toHaveAttribute("aria-current", "true");
    expect(within(march).getByText("(Selected)")).toBeVisible();
    expect(
      within(march).getByText("Revenue fell 27% versus the prior month."),
    ).toBeVisible();
  });

  describe("scroll box", () => {
    const widths = { scroll: 0, client: 0 };
    const mockWidths = (scroll: number, client: number) => {
      Object.assign(widths, { scroll, client });
      vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(
        () => widths.scroll,
      );
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
        () => widths.client,
      );
    };
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("is reachable by keyboard when the table doesn't fit, under its own name", async () => {
      mockWidths(900, 300);
      const table = await openTable();
      const box = table.closest("[data-scroll-x]");
      expect(box).toHaveClass("overflow-x-auto");
      expect(box).toHaveAttribute("tabindex", "0");
      expect(box).toHaveAttribute("role", "region");
      expect(box).toHaveAccessibleName("MoM by month and market, scrollable");
    });

    it("is no Tab stop when the table fits", async () => {
      mockWidths(300, 300);
      const table = await openTable();
      const box = table.closest("[data-scroll-x]");
      expect(box).not.toHaveAttribute("tabindex");
      expect(box).not.toHaveAttribute("role");
    });
  });
});
