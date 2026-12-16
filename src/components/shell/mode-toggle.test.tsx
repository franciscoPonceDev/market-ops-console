import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ModeToggle } from "./mode-toggle";

describe("ModeToggle", () => {
  it("is a radio group named View that shows the current mode", () => {
    render(<ModeToggle value="analyst" onChange={() => {}} />);
    const group = screen.getByRole("group", { name: "View" });
    expect(group).toBeVisible();
    expect(screen.getByRole("radio", { name: "Analyst" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Executive" })).not.toBeChecked();
  });

  it("reports the chosen mode", async () => {
    const onChange = vi.fn();
    render(<ModeToggle value="executive" onChange={onChange} />);
    await userEvent
      .setup()
      .click(screen.getByRole("radio", { name: "Analyst" }));
    expect(onChange).toHaveBeenCalledWith("analyst");
  });

  it("can be disabled without a handler and still shows the value", () => {
    render(<ModeToggle value="executive" disabled />);
    expect(screen.getByRole("radio", { name: "Executive" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Executive" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Analyst" })).toBeDisabled();
  });
});
