import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { READER_ONLY } from "@/components/ui/table-cell";
import { stubTableLayout } from "@/test/stub-table-layout";
import { FactTable } from "./fact-table";

stubTableLayout();

const latest = dataset.meta.latestPeriod;
const hrefAt = () => "#";
const table = () => screen.getByRole("table", { name: "Figures by month" });
const prior = () =>
  within(table()).queryByRole("columnheader", { name: /Prior year/ });

const show = (marketId?: string) =>
  render(
    <FactTable
      dataset={dataset}
      node={{ marketId }}
      period={latest}
      hrefAt={hrefAt}
    />,
  );

describe("FactTable columns", () => {
  it("starts without Prior year, and Columns brings it back", async () => {
    show();
    expect(prior()).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    const box = screen.getByRole("checkbox", { name: "Prior year" });
    expect(box).not.toBeChecked();
    await userEvent.click(box);
    expect(prior()).toBeInTheDocument();
  });

  it("keeps the choice through a drill", async () => {
    const { rerender } = show();
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Prior year" }));
    rerender(
      <FactTable
        dataset={dataset}
        node={{ marketId: "de" }}
        period={latest}
        hrefAt={hrefAt}
      />,
    );
    expect(prior()).toBeInTheDocument();
  });
});

describe("FactTable selected month", () => {
  it("is bold, with ' (Selected)' for screen readers only", () => {
    show("de");
    const cell = within(table())
      .getAllByRole("row")
      .filter((row) => row.getAttribute("aria-current") === "true")[0]
      ?.querySelector("td");
    if (!cell) throw new Error("no selected row");
    expect(cell).toHaveClass("font-semibold");
    expect(cell.textContent).toMatch(/^\w{3} \d{4} \(Selected\)$/);
    const note = within(cell).getByText("(Selected)");
    expect(note).toHaveClass(...READER_ONLY.split(" "));
    expect(note.textContent).toBe(" (Selected)");
  });
});
