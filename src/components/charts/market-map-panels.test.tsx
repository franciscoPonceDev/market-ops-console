import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { Metric, Node } from "@/lib/selectors";
import { westToEast } from "./map-geometry";
import { mapModel } from "./map-model";
import MarketMapPanels from "./market-map-panels";

const latest = dataset.meta.latestPeriod;
const first = dataset.meta.periods[0] ?? latest;
const westernmost = westToEast(dataset.markets)[0];
const europe = dataset.regions.find((region) => region.id === "eu");

const hrefFor = (node: Node) =>
  `?${new URLSearchParams(Object.entries(node).filter(([, v]) => v)).toString()}`;

function renderPanels({
  node = {},
  period = latest,
  kpi = "revenue",
  activeId = null,
  onActive = vi.fn(),
}: {
  node?: Node;
  period?: string;
  kpi?: Metric;
  activeId?: string | null;
  onActive?: (id: string | null) => void;
} = {}) {
  const view = render(
    <MarketMapPanels
      model={mapModel(dataset, { node, period, kpi })}
      insetRegion={node.regionId ? undefined : europe}
      productId={node.productId}
      hrefFor={hrefFor}
      activeId={activeId}
      onActive={onActive}
    />,
  );
  return { ...view, onActive };
}

const chips = () =>
  screen.getAllByRole("link").filter((link) => link.hasAttribute("data-step"));

describe("MarketMapPanels labels", () => {
  it("links every market by name, figure and status", () => {
    renderPanels();
    const de = screen.getByRole("link", { name: /^Germany: revenue \$/ });
    expect(de).toHaveAccessibleName(
      /^Germany: revenue \$\d\.\d\dM, off track$/,
    );
    expect(de).toHaveAttribute("href", "?marketId=de");
    expect(screen.getAllByRole("link")).toHaveLength(13);
  });
});

describe("MarketMapPanels chips", () => {
  it("shows the figure on the chip, and the figure is part of the name", () => {
    renderPanels();
    expect(chips()).toHaveLength(13);
    for (const chip of chips()) {
      const text = chip.textContent ?? "";
      expect(text).toMatch(/\$\d\.\d\dM/);
      expect(chip.getAttribute("aria-label")).toContain(text.trim());
    }
  });

  it("leaves status out of the name and chip when it doesn't apply", () => {
    renderPanels({ period: first });
    const de = screen.getByRole("link", { name: /^Germany/ });
    expect(de).toHaveAccessibleName(/^Germany: revenue \$\d\.\d\dM$/);
    expect(de.querySelector("svg")).toBeNull();
  });

  it("shows a status icon on the chip when it applies", () => {
    renderPanels();
    expect(
      screen.getByRole("link", { name: /^Germany/ }).querySelector("svg"),
    ).not.toBeNull();
  });

  it("shows a dash and says no data where there is no value", () => {
    renderPanels({ kpi: "mom", period: first });
    const de = screen.getByRole("link", { name: /^Germany/ });
    expect(de).toHaveAccessibleName("Germany: month on month, no data");
    expect(de).toHaveTextContent("–");
  });

  it("gives a market the same step in the portfolio and in its region", () => {
    const stepOf = (id: string) =>
      screen
        .getByRole("link", { name: new RegExp(`^${id}:`) })
        .getAttribute("data-step");
    const { unmount } = renderPanels({ kpi: "yoy" });
    const inPortfolio = stepOf("Germany");
    unmount();
    renderPanels({ kpi: "yoy", node: { regionId: "eu" } });
    expect(stepOf("Germany")).toBe(inPortfolio);
    expect(inPortfolio).not.toBeNull();
  });
});

describe("MarketMapPanels layout", () => {
  const listed = (name: string) =>
    within(screen.getByRole("list", { name })).getAllByRole("link");
  const shapes = (container: HTMLElement) =>
    [...container.querySelectorAll("svg path[data-market]")].map((path) =>
      path.getAttribute("data-market"),
    );

  it("has the world and a Europe inset for the portfolio, labelling Europe only in the inset", () => {
    renderPanels();
    expect(listed("World")).toHaveLength(8);
    expect(listed("Europe, enlarged")).toHaveLength(5);
    expect(
      listed("Europe, enlarged").map((link) => link.getAttribute("href")),
    ).toContain("?marketId=de");
    expect(
      listed("World").map((link) => link.getAttribute("href")),
    ).not.toContain("?marketId=de");
  });

  it("draws Europe on both panels, and frames it on the world", () => {
    const { container } = renderPanels();
    expect(shapes(container).filter((id) => id === "de")).toHaveLength(2);
    expect(container.querySelectorAll("[data-frame]")).toHaveLength(1);
  });

  it("makes a European shape on the world panel a link too", () => {
    const { container } = renderPanels();
    const world = container.querySelector("svg[data-panel]");
    expect(
      world?.querySelector("a[href='?marketId=de'] path[data-market='de']"),
    ).not.toBeNull();
  });

  it("has one panel for a region, with no inset", () => {
    const { container } = renderPanels({ node: { regionId: "eu" } });
    expect(container.querySelectorAll("svg[data-panel]")).toHaveLength(1);
    expect(shapes(container)).toHaveLength(5);
    expect(container.querySelectorAll("[data-frame]")).toHaveLength(0);
    expect(screen.queryByText("Europe, enlarged")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("labels everything on the world when there is no inset region", () => {
    const { container } = render(
      <MarketMapPanels
        model={mapModel(dataset, { node: {}, period: latest, kpi: "revenue" })}
        insetRegion={undefined}
        productId={undefined}
        hrefFor={hrefFor}
        activeId={null}
        onActive={vi.fn()}
      />,
    );
    expect(container.querySelectorAll("svg[data-panel]")).toHaveLength(1);
    expect(screen.getAllByRole("link")).toHaveLength(13);
  });

  it("hides the shapes from assistive technology", () => {
    const { container } = renderPanels();
    for (const svg of container.querySelectorAll("svg[viewBox]")) {
      expect(svg).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("MarketMapPanels keyboard", () => {
  const tabStops = () =>
    screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("tabindex") === "0");
  const name = (link: HTMLElement) => link.getAttribute("data-market");

  it("has one tab stop across both panels, on the westernmost market", () => {
    renderPanels();
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toHaveAttribute("data-market", westernmost);
  });

  it("describes the arrow keys", () => {
    renderPanels();
    for (const list of screen.getAllByRole("list")) {
      expect(list).toHaveAccessibleDescription(/arrow keys/);
    }
  });

  it("gives the label that Tab reaches the arrow-key hint, and no other", () => {
    renderPanels();
    const described = chips().filter((chip) =>
      chip.hasAttribute("aria-describedby"),
    );
    expect(described).toHaveLength(1);
    expect(described[0]).toHaveAttribute("tabindex", "0");
    expect(described[0]).toHaveAccessibleDescription(/arrow keys/);
  });

  it("moves west to east with the arrow keys, across both panels", async () => {
    const user = userEvent.setup();
    renderPanels();
    await user.tab();
    const visited = [name(document.activeElement as HTMLElement)];
    for (let i = 0; i < 12; i++) {
      await user.keyboard("{ArrowRight}");
      visited.push(name(document.activeElement as HTMLElement));
    }
    expect(visited).toHaveLength(13);
    expect(new Set(visited).size).toBe(13);
    expect(visited.slice(-2)).toEqual(["au", "jp"]);
    // Germany is in the inset, between the world's Americas and Asia.
    expect(visited.indexOf("de")).toBeGreaterThan(visited.indexOf("br"));
    expect(visited.indexOf("de")).toBeLessThan(visited.indexOf("in"));
  });

  it("goes back with ArrowLeft, and to the ends with Home and End", async () => {
    const user = userEvent.setup();
    renderPanels();
    await user.tab();
    await user.keyboard("{End}");
    expect(document.activeElement).toHaveAttribute("data-market", "jp");
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toHaveAttribute("data-market", "au");
    await user.keyboard("{Home}");
    expect(document.activeElement).toHaveAttribute("data-market", westernmost);
  });

  it("does not wrap at either end", async () => {
    const user = userEvent.setup();
    renderPanels();
    await user.tab();
    const west = document.activeElement;
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(west);
    await user.keyboard("{End}{ArrowRight}");
    expect(document.activeElement).toHaveAttribute("data-market", "jp");
  });

  it("leaves modified arrows to the browser, and Up and Down to the page", async () => {
    const user = userEvent.setup();
    renderPanels();
    await user.tab();
    const west = document.activeElement;
    for (const key of [
      "{Alt>}{ArrowRight}{/Alt}",
      "{Control>}{ArrowRight}{/Control}",
      "{Meta>}{ArrowRight}{/Meta}",
    ]) {
      await user.keyboard(key);
      expect(document.activeElement).toBe(west);
    }
    const down = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    west?.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(false);
  });

  it("returns the tab stop to the westernmost market after focus leaves", async () => {
    const user = userEvent.setup();
    renderPanels();
    await user.tab();
    await user.keyboard("{End}");
    await user.tab();
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toHaveAttribute("data-market", westernmost);
  });
});

describe("MarketMapPanels active market", () => {
  it("reports focus on a chip, and clears when focus leaves", async () => {
    const user = userEvent.setup();
    const { onActive } = renderPanels();
    await user.tab();
    expect(onActive).toHaveBeenLastCalledWith(westernmost);
    await user.tab();
    expect(onActive).toHaveBeenLastCalledWith(null);
  });

  it("reports pointing at a chip or a shape, and clears on leaving", async () => {
    const user = userEvent.setup();
    const { onActive, container } = renderPanels();
    await user.hover(screen.getByRole("link", { name: /^Japan/ }));
    expect(onActive).toHaveBeenLastCalledWith("jp");
    await user.unhover(screen.getByRole("link", { name: /^Japan/ }));
    expect(onActive).toHaveBeenLastCalledWith(null);
    const shape = container.querySelector("path[data-market='de']");
    if (!shape) throw new Error("no shape");
    await user.hover(shape);
    expect(onActive).toHaveBeenLastCalledWith("de");
  });

  it("goes back to the focused market when the pointer leaves another one", async () => {
    const user = userEvent.setup();
    const { onActive } = renderPanels();
    await user.tab();
    const japan = screen.getByRole("link", { name: /^Japan/ });
    await user.hover(japan);
    expect(onActive).toHaveBeenLastCalledWith("jp");
    await user.unhover(japan);
    expect(onActive).toHaveBeenLastCalledWith(westernmost);
  });

  it("outlines the active market on every panel that draws it", () => {
    const { container } = renderPanels({ activeId: "de" });
    expect(container.querySelectorAll("path[data-active]")).toHaveLength(2);
  });

  it("outlines nothing when none is active", () => {
    const { container } = renderPanels();
    expect(container.querySelectorAll("path[data-active]")).toHaveLength(0);
  });

  it("doesn't take focus when a shape is pressed", () => {
    const { container } = renderPanels();
    const shape = container.querySelector("path[data-market='jp']");
    if (!shape) throw new Error("no shape for Japan");
    // False means the press was cancelled, so the browser leaves focus alone.
    expect(fireEvent.mouseDown(shape)).toBe(false);
  });

  it("keeps the shapes' links out of the tab order", () => {
    const { container } = renderPanels();
    for (const link of container.querySelectorAll("svg a")) {
      expect(link).toHaveAttribute("tabindex", "-1");
    }
  });
});
