import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { Node } from "@/lib/selectors";
import { FactTable } from "./fact-table";

// jsdom has no layout: give the scroll box and its rows a size, or nothing is in the window.
const sizes = [
  "offsetHeight",
  "offsetWidth",
  "clientHeight",
  "clientWidth",
] as const;
const originals = sizes.map((name) =>
  Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
);
beforeAll(() => {
  for (const name of sizes)
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        if (this.tagName === "TR") return 32;
        return this.hasAttribute("data-scroll-x") ? 384 : 0;
      },
    });
});
afterAll(() => {
  sizes.forEach((name, i) => {
    const original = originals[i];
    if (original) Object.defineProperty(HTMLElement.prototype, name, original);
  });
});

const latest = dataset.meta.latestPeriod;
const hrefAt = (marketId: string, productId: string, period: string) =>
  `?market=${marketId}&product=${productId}&period=${period}`;
const table = () => screen.getByRole("table", { name: "Figures by month" });
const bodyRows = () =>
  within(table())
    .getAllByRole("row")
    .filter((row) => row.querySelector("td") !== null);
const header = (name: RegExp) =>
  within(table()).getByRole("columnheader", { name });
const firstLinks = (n: number) =>
  bodyRows()
    .slice(0, n)
    .map((row) => within(row).getByRole("link").getAttribute("aria-label"));

const show = (node: Node = {}, period = latest) =>
  render(
    <FactTable dataset={dataset} node={node} period={period} hrefAt={hrefAt} />,
  );

describe("FactTable", () => {
  it.each([
    ["the portfolio", {}, 1561],
    ["Germany", { marketId: "de" }, 121],
    ["one product there", { marketId: "de", productId: "veltrix" }, 25],
  ])("counts every row for %s", (_, node, count) => {
    show(node);
    expect(table()).toHaveAttribute("aria-rowcount", String(count));
  });

  it("states the exact row count", () => {
    show();
    expect(screen.getByText("1,560 rows.")).toBeInTheDocument();
  });

  it("numbers the rows, the header being the first", () => {
    show();
    expect(bodyRows()[0]).toHaveAttribute("aria-rowindex", "2");
    expect(bodyRows()[1]).toHaveAttribute("aria-rowindex", "3");
  });

  it("renders only a window of rows", () => {
    show();
    expect(bodyRows().length).toBeGreaterThan(5);
    expect(bodyRows().length).toBeLessThan(60);
  });

  it("starts with the newest month, then market, then product", () => {
    show();
    expect(firstLinks(2)).toEqual([
      "Australia, Calyx, May 2026",
      "Australia, Nuvora, May 2026",
    ]);
    expect(header(/Month/)).toHaveAttribute("aria-sort", "descending");
  });

  it("sorts by a header button and says so on the header", async () => {
    show({ marketId: "de" });
    const button = within(header(/^Revenue/)).getByRole("button");
    await userEvent.click(button);
    const direction = header(/^Revenue/).getAttribute("aria-sort");
    expect(direction).toBe("descending");
    expect(header(/Month/)).not.toHaveAttribute("aria-sort");
    await userEvent.click(button);
    expect(header(/^Revenue/)).toHaveAttribute("aria-sort", "ascending");
  });

  it.each([
    ["Market", /^Market/, "Australia, Calyx, May 2026"],
    ["Product", /^Product/, "Australia, Calyx, May 2026"],
  ])(
    "sorts %s from A on the first click, newest month first within it",
    async (_, name, first) => {
      show();
      await userEvent.click(within(header(name)).getByRole("button"));
      expect(header(name)).toHaveAttribute("aria-sort", "ascending");
      expect(firstLinks(1)).toEqual([first]);
      await userEvent.click(within(header(name)).getByRole("button"));
      expect(header(name)).toHaveAttribute("aria-sort", "descending");
      expect(firstLinks(1)[0]).toContain("May 2026");
    },
  );

  it("keeps the first month, which has no MoM, last either way", async () => {
    show({ marketId: "de", productId: "veltrix" });
    const button = within(header(/^MoM/)).getByRole("button");
    for (let i = 0; i < 2; i++) {
      await userEvent.click(button);
      expect(firstLinks(1)[0]).not.toContain("Jun 2024");
    }
  });

  it("hides a column from the Columns list", async () => {
    show({ marketId: "de" });
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Units" }));
    expect(
      within(table()).queryByRole("columnheader", { name: /Units/ }),
    ).not.toBeInTheDocument();
  });

  it("doesn't offer to hide Month, Market or Product", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    const names = screen
      .getAllByRole("checkbox")
      .map((box) => box.closest("label")?.textContent);
    expect(names).toEqual([
      "Revenue",
      "Forecast",
      "Units",
      "Prior year",
      "MoM",
      "YoY",
      "Vs forecast",
    ]);
  });

  it("marks the selected month's rows in text", () => {
    show({ marketId: "de", productId: "veltrix" });
    const [first, second] = bodyRows();
    expect(first).toHaveAttribute("aria-current", "true");
    expect(first).toHaveTextContent("(Selected)");
    expect(second).not.toHaveAttribute("aria-current");
    expect(second).not.toHaveTextContent("(Selected)");
  });

  it("links each row to its market, product and own month", () => {
    show({ marketId: "de", productId: "veltrix" });
    const row = bodyRows()[1] as HTMLElement;
    expect(
      within(row).getByRole("link", { name: "Germany, Veltrix, Apr 2026" }),
    ).toHaveAttribute("href", "?market=de&product=veltrix&period=2026-04");
  });

  it("keeps the focused row in the table when it scrolls out of view", () => {
    show();
    const link = within(bodyRows()[0] as HTMLElement).getByRole("link");
    act(() => link.focus());
    const box = screen.getByRole("region", { name: /Figures by month/ });
    box.scrollTop = 20000;
    fireEvent.scroll(box);
    expect(link).toBeInTheDocument();
    expect(link).toHaveFocus();
    expect(bodyRows().length).toBeLessThan(60);
  });
});
