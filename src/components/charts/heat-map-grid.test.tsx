import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { Node } from "@/lib/selectors";
import { HeatMapGrid, type HeatCellRef } from "./heat-map-grid";
import { heatMapModel } from "./heat-map-model";

const latest = dataset.meta.latestPeriod;
const periods = dataset.meta.periods;
const first = periods[0] ?? latest;
const hrefAt = (marketId: string, period: string) =>
  `?market=${marketId}&period=${period}`;

type Props = {
  node?: Node;
  period?: string;
  showStatus?: boolean;
  onActive?: (cell: HeatCellRef | null) => void;
  hrefAt?: (marketId: string, period: string) => string;
};

function ui({
  node = {},
  period = latest,
  showStatus = true,
  onActive = () => {},
  hrefAt: href = hrefAt,
}: Props = {}) {
  return (
    <HeatMapGrid
      model={heatMapModel(dataset, { node, metric: "mom" })}
      period={period}
      label="Month on month change by market"
      showStatus={showStatus}
      hrefAt={href}
      onActive={onActive}
    />
  );
}

const cellLink = (id: string, period: string) => {
  const link = document.querySelector<HTMLElement>(
    `[data-cell="${id} ${period}"]`,
  );
  if (!link) throw new Error(`no cell ${id} ${period}`);
  return link;
};
const focus = (id: string, period: string) =>
  act(() => cellLink(id, period).focus());
const blur = (id: string, period: string) =>
  act(() => cellLink(id, period).blur());
const focused = () => document.activeElement?.getAttribute("data-cell");

describe("HeatMapGrid structure", () => {
  it("is a named grid with a row header per market", () => {
    render(ui());
    const grid = screen.getByRole("grid", {
      name: "Month on month change by market",
    });
    expect(grid.tagName).toBe("TABLE");
    const names = within(grid)
      .getAllByRole("rowheader")
      .map((h) => h.textContent);
    expect(names).toHaveLength(13);
    expect(names.join()).toContain("Germany");
  });

  it("has a year row above a month row, with scopes", () => {
    render(ui());
    const year = screen.getByRole("columnheader", { name: "2026" });
    expect(year).toHaveAttribute("colspan", "5");
    expect(year).toHaveAttribute("scope", "colgroup");
    const juns = screen.getAllByRole("columnheader", { name: "Jun" });
    expect(juns).toHaveLength(2);
    expect(juns[0]).toHaveAttribute("scope", "col");
    expect(screen.getAllByRole("rowheader")[0]).toHaveAttribute("scope", "row");
  });
});

describe("HeatMapGrid semantics", () => {
  it("is read-only", () => {
    render(ui());
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
  });

  it("has a column group for the names and one per year", () => {
    const { container } = render(ui());
    const spans = [...container.querySelectorAll("colgroup")].map(
      (group) => group.span,
    );
    expect(spans).toEqual([1, 7, 12, 5]);
  });

  it("says which month is selected in its header's name", () => {
    render(ui({ period: "2026-03" }));
    expect(
      screen.getAllByRole("columnheader", { name: "Mar, selected" }),
    ).toHaveLength(1);
    expect(screen.getAllByRole("columnheader", { name: "Mar" })).toHaveLength(
      1,
    );
  });
});

describe("HeatMapGrid cells", () => {
  it("links each cell to its market in its month, named by the model", () => {
    render(ui());
    const link = screen.getByRole("link", {
      name: "Germany, Mar 2026: −27.2%, anomaly noted",
    });
    expect(link).toHaveAttribute("href", "?market=de&period=2026-03");
    expect(link).toHaveAttribute("data-cell", "de 2026-03");
    expect(link).toHaveAttribute("data-step", "1");
    expect(link).toHaveClass("text-div-1-text");
    expect(within(link).getByText("−−−")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(
      screen.getByRole("link", { name: "Germany, Jun 2024: no data" }),
    ).toHaveAttribute("data-step", "none");
  });

  it("marks the selected month's header, bold and underlined", () => {
    render(ui({ period: "2026-03" }));
    const current = document.querySelectorAll('[aria-current="true"]');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Mar");
    expect(current[0]).toHaveClass("font-bold", "underline");
  });
});

describe("HeatMapGrid tab stop", () => {
  it("is the first market in the selected month, and only that", () => {
    render(ui({ period: "2026-03" }));
    const stops = screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("tabindex") === "0");
    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAttribute("data-cell", "us 2026-03");
  });

  it("stays on the last focused cell after blur", () => {
    render(ui());
    focus("de", "2026-03");
    blur("de", "2026-03");
    expect(cellLink("de", "2026-03")).toHaveAttribute("tabindex", "0");
    expect(cellLink("us", latest)).toHaveAttribute("tabindex", "-1");
  });

  it("falls back to the first market when that cell leaves the view", () => {
    const { rerender } = render(ui());
    focus("de", "2026-03");
    blur("de", "2026-03");
    rerender(ui({ node: { regionId: "na" } }));
    expect(cellLink("us", latest)).toHaveAttribute("tabindex", "0");
  });
});

describe("HeatMapGrid keys", () => {
  it("moves one cell with the arrows and stops at the edges", async () => {
    const user = userEvent.setup();
    render(ui());
    focus("us", first);
    await user.keyboard("{ArrowLeft}{ArrowUp}");
    expect(focused()).toBe(`us ${first}`);
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe(`us ${periods[1]}`);
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe(`ca ${periods[1]}`);
    await user.keyboard("{ArrowLeft}{ArrowUp}");
    expect(focused()).toBe(`us ${first}`);
    focus("es", latest);
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe(`es ${latest}`);
  });

  it("stops at the last row", async () => {
    const user = userEvent.setup();
    render(ui());
    const rows = screen.getAllByRole("row").slice(2);
    const lastId = rows[rows.length - 1]
      ?.querySelector("[data-cell]")
      ?.getAttribute("data-cell")
      ?.split(" ")[0];
    focus(lastId ?? "", latest);
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe(`${lastId} ${latest}`);
  });

  it("goes to the row's ends with Home and End, and the corners with Ctrl", async () => {
    const user = userEvent.setup();
    render(ui());
    focus("de", "2026-03");
    await user.keyboard("{Home}");
    expect(focused()).toBe(`de ${first}`);
    await user.keyboard("{End}");
    expect(focused()).toBe(`de ${latest}`);
    await user.keyboard("{Control>}{Home}{/Control}");
    expect(focused()).toBe(`us ${first}`);
    await user.keyboard("{Control>}{End}{/Control}");
    const rows = screen.getAllByRole("row").slice(2);
    const lastId = rows[rows.length - 1]
      ?.querySelector("[data-cell]")
      ?.getAttribute("data-cell");
    expect(focused()).toBe(`${lastId?.split(" ")[0]} ${latest}`);
  });

  it("leaves other Alt, Ctrl and Meta combinations alone", () => {
    render(ui());
    const link = cellLink("de", "2026-03");
    link.focus();
    for (const init of [
      { key: "ArrowLeft", altKey: true },
      { key: "ArrowRight", ctrlKey: true },
      { key: "ArrowDown", metaKey: true },
      { key: "Home", altKey: true },
      { key: "End", metaKey: true },
    ]) {
      expect(fireEvent.keyDown(link, init)).toBe(true);
    }
    expect(focused()).toBe("de 2026-03");
  });

  it("takes over a handled key", () => {
    render(ui());
    const link = cellLink("de", "2026-03");
    link.focus();
    expect(fireEvent.keyDown(link, { key: "ArrowRight" })).toBe(false);
  });
});

describe("HeatMapGrid status", () => {
  it("shows each market's status with text for screen readers", () => {
    render(ui());
    const spain = screen.getByRole("rowheader", { name: /Spain/ });
    expect(within(spain).getByText("Off track")).toHaveClass("h-px");
  });

  it("shows none, but keeps the space, when a status means nothing", () => {
    const { container } = render(ui({ showStatus: false }));
    expect(screen.queryByText("Off track")).toBeNull();
    const spain = screen.getByRole("rowheader", { name: /Spain/ });
    expect(spain.querySelector("[data-status-slot]")).not.toBeNull();
    expect(container.querySelector("[data-status-slot] svg")).toBeNull();
  });
});

describe("HeatMapGrid reporting", () => {
  it("reports the cell on focus and hover, and clears on blur and leave", async () => {
    const onActive = vi.fn();
    render(ui({ onActive }));
    const de = cellLink("de", "2026-03");
    const cell = { marketId: "de", period: "2026-03" };
    fireEvent.focus(de);
    expect(onActive).toHaveBeenLastCalledWith(cell);
    fireEvent.blur(de);
    expect(onActive).toHaveBeenLastCalledWith(null);
    fireEvent.mouseEnter(de);
    expect(onActive).toHaveBeenLastCalledWith(cell);
    fireEvent.mouseLeave(de);
    expect(onActive).toHaveBeenLastCalledWith(null);
  });

  it("returns to the focused cell after the pointer leaves another", () => {
    const onActive = vi.fn();
    render(ui({ onActive }));
    focus("de", "2026-03");
    fireEvent.mouseEnter(cellLink("gb", "2026-03"));
    fireEvent.mouseLeave(cellLink("gb", "2026-03"));
    expect(onActive).toHaveBeenLastCalledWith({
      marketId: "de",
      period: "2026-03",
    });
  });

  it("clears the report when a view change removes the active cell", () => {
    const onActive = vi.fn();
    const { rerender } = render(ui({ onActive }));
    fireEvent.mouseEnter(cellLink("de", "2026-03"));
    rerender(ui({ onActive, node: { regionId: "na" } }));
    expect(onActive).toHaveBeenLastCalledWith(null);
  });
});

describe("HeatMapGrid redraws", () => {
  it("redraws at most two rows for an arrow press, and none for hover", async () => {
    const user = userEvent.setup();
    const spy = vi.fn(hrefAt);
    render(ui({ hrefAt: spy }));
    const perRow = periods.length;
    focus("de", "2026-03");
    spy.mockClear();
    fireEvent.mouseEnter(cellLink("gb", "2026-03"));
    fireEvent.mouseLeave(cellLink("gb", "2026-03"));
    expect(spy).not.toHaveBeenCalled();
    await user.keyboard("{ArrowDown}");
    expect(spy.mock.calls.length).toBeLessThanOrEqual(2 * perRow);
    expect(spy.mock.calls.length).toBeGreaterThan(0);
  });
});

describe("HeatMapGrid scrolling", () => {
  const original = {
    left: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetLeft"),
    width: Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetWidth",
    ),
  };
  afterEach(() => {
    if (original.left)
      Object.defineProperty(HTMLElement.prototype, "offsetLeft", original.left);
    if (original.width)
      Object.defineProperty(
        HTMLElement.prototype,
        "offsetWidth",
        original.width,
      );
  });

  it("scrolls the selected month into view by setting scrollLeft", () => {
    Object.defineProperty(HTMLElement.prototype, "offsetLeft", {
      configurable: true,
      get() {
        return this.getAttribute("aria-current") ? 900 : 0;
      },
    });
    const { container } = render(ui());
    const scroller = container.querySelector("[data-scroll-x]");
    expect(scroller).toHaveClass("overflow-x-auto", "isolate");
    expect((scroller as HTMLElement).scrollLeft).toBeGreaterThan(0);
  });
});
