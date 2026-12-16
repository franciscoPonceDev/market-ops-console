import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PeriodPicker } from "./period-picker";

const periods = ["2026-03", "2026-05", "2026-04"];

describe("PeriodPicker", () => {
  it("lists every period newest first, labelled with month and year", () => {
    render(
      <PeriodPicker periods={periods} value="2026-05" onChange={() => {}} />,
    );
    const options = within(
      screen.getByRole("combobox", { name: "Period" }),
    ).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "May 2026",
      "Apr 2026",
      "Mar 2026",
    ]);
    expect(options.map((o) => o.getAttribute("value"))).toEqual([
      "2026-05",
      "2026-04",
      "2026-03",
    ]);
  });

  it("shows the selected period", () => {
    render(
      <PeriodPicker periods={periods} value="2026-04" onChange={() => {}} />,
    );
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveValue(
      "2026-04",
    );
  });

  it("reports the raw period value on change", async () => {
    const onChange = vi.fn();
    render(
      <PeriodPicker periods={periods} value="2026-05" onChange={onChange} />,
    );
    await userEvent
      .setup()
      .selectOptions(
        screen.getByRole("combobox", { name: "Period" }),
        "2026-03",
      );
    expect(onChange).toHaveBeenCalledWith("2026-03");
  });

  it("can be disabled without a handler and still shows the value", () => {
    render(<PeriodPicker periods={periods} value="2026-05" disabled />);
    const select = screen.getByRole("combobox", { name: "Period" });
    expect(select).toBeDisabled();
    expect(select).toHaveValue("2026-05");
  });
});
