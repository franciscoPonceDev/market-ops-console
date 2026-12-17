import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { Node } from "@/lib/selectors";
import { stubTableLayout } from "@/test/stub-table-layout";
import { FactTable } from "./fact-table";

stubTableLayout();

const latest = dataset.meta.latestPeriod;
const hrefAt = (marketId: string, productId: string, period: string) =>
  `?market=${marketId}&product=${productId}&period=${period}`;
const table = () => screen.getByRole("table", { name: "Figures by month" });
const links = () => within(table()).getAllByRole("link");
const label = (link: HTMLElement) => link.getAttribute("aria-label");
const tabStops = () =>
  links().filter((link) => link.getAttribute("tabindex") === "0");
const bodyRows = () =>
  within(table())
    .getAllByRole("row")
    .filter((row) => row.querySelector("td") !== null);
const linkOf = (index: number) => {
  const row = bodyRows()[index];
  if (!row) throw new Error(`no row ${index}`);
  return within(row).getByRole("link");
};

const element = (node: Node, period: string) => (
  <FactTable dataset={dataset} node={node} period={period} hrefAt={hrefAt} />
);
const show = (node: Node = {}, period = latest) =>
  render(element(node, period));

describe("FactTable keyboard", () => {
  it("has one tab stop: the first row of the selected month", () => {
    show();
    expect(tabStops().map(label)).toEqual([label(linkOf(0))]);
  });

  it("leaves the scroll box out of the tab order, since the rows are in it", () => {
    show();
    expect(
      screen.getByRole("region", { name: /Figures by month/ }),
    ).not.toHaveAttribute("tabindex");
  });

  it("moves the tab stop to the row last focused", async () => {
    const user = userEvent.setup();
    show();
    const target = linkOf(3);
    target.focus();
    await user.click(screen.getByRole("button", { name: "Columns" }));
    expect(tabStops().map(label)).toEqual([label(target)]);
  });

  it("moves between rows with the arrow keys, and stops at the ends", async () => {
    const user = userEvent.setup();
    show();
    const first = label(linkOf(0));
    const second = label(linkOf(1));
    linkOf(0).focus();
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toHaveAttribute("aria-label", first);
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toHaveAttribute("aria-label", second);
    expect(tabStops().map(label)).toEqual([second]);
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toHaveAttribute("aria-label", first);
  });

  it("doesn't take focus back later when an arrow had nowhere to go", async () => {
    const user = userEvent.setup();
    show();
    linkOf(0).focus();
    await user.keyboard("{ArrowUp}");
    const columns = screen.getByRole("button", { name: "Columns" });
    await user.click(columns);
    expect(columns).toHaveFocus();
  });

  it("reaches the first and last rows with Home and End, drawing the last one", async () => {
    const user = userEvent.setup();
    show();
    linkOf(0).focus();
    await user.keyboard("{End}");
    const last = document.activeElement as HTMLElement;
    expect(within(table()).getAllByRole("row").at(-1)).toContainElement(last);
    expect(last).toHaveAttribute(
      "aria-label",
      expect.stringContaining("Jun 2024"),
    );
    expect(tabStops()).toEqual([last]);
    await user.keyboard("{Home}");
    expect(document.activeElement).toHaveAttribute(
      "aria-label",
      label(linkOf(0)),
    );
  });

  it("leaves Alt, Ctrl and Meta arrows to the browser", async () => {
    const user = userEvent.setup();
    show();
    const first = linkOf(0);
    first.focus();
    await user.keyboard(
      "{Alt>}{ArrowDown}{/Alt}{Control>}{ArrowDown}{/Control}",
    );
    expect(first).toHaveFocus();
  });

  it("leaves the table with Tab, forwards", async () => {
    const user = userEvent.setup();
    show();
    linkOf(0).focus();
    await user.tab();
    expect(table().contains(document.activeElement)).toBe(false);
  });

  it("still has a tab stop after sorting moves the remembered row out of the drawn window", async () => {
    const user = userEvent.setup();
    show();
    linkOf(0).focus();
    await user.click(
      within(
        within(table()).getByRole("columnheader", { name: /^Revenue/ }),
      ).getByRole("button"),
    );
    expect(tabStops()).toHaveLength(1);
  });

  it("falls back to the selected month's first row when the remembered row is filtered away", () => {
    const view = show();
    linkOf(0).focus();
    view.rerender(element({ marketId: "de" }, latest));
    expect(tabStops().map(label)).toEqual([label(linkOf(0))]);
    expect(label(linkOf(0))).toContain("Germany");
  });

  it("tells keyboard users about the arrow keys, on the table and on the row Tab reaches", () => {
    show();
    expect(table()).toHaveAccessibleDescription(/arrow keys/);
    expect(tabStops()[0]).toHaveAccessibleDescription(/arrow keys/);
    const described = links().filter((link) =>
      link.hasAttribute("aria-describedby"),
    );
    expect(described).toHaveLength(1);
  });
});

describe("FactTable market cell", () => {
  it("is the row's header, left aligned and not bold", () => {
    show({ marketId: "de" });
    const row = bodyRows()[0];
    if (!row) throw new Error("no row");
    const cell = within(row).getByRole("rowheader");
    expect(cell).toHaveAttribute("scope", "row");
    expect(cell).toHaveTextContent("Germany");
    expect(cell).toHaveClass("text-left", "font-normal");
    expect(within(cell).getByRole("link")).toBeInTheDocument();
  });
});
