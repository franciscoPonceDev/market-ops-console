import { screen, waitFor } from "@testing-library/react";
import "@radix-ui/react-dialog";
import "cmdk";
import { describe, expect, it, vi } from "vitest";
import { palette, renderHome, trigger } from "./palette-test-utils";

// The dialog's own libraries are loaded up front, so only the gate is waited for.
// The palette's code is held back until the test lets it through.
const gate = vi.hoisted(() => {
  let release: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { opened, release: () => release() };
});

vi.mock("./command-dialog", async (importOriginal) => {
  await gate.opened;
  return importOriginal();
});

describe("the search button while the palette's code loads", () => {
  it("shows it is busy, keeps its name, and clears when the palette opens", async () => {
    const { user } = renderHome();
    expect(trigger()).not.toHaveAttribute("aria-busy");

    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-busy", "true");
    expect(trigger()).toHaveAccessibleName("Search markets");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    gate.release();
    await waitFor(() => expect(palette()).toBeVisible());
    // The open dialog hides the page behind it from the accessibility tree.
    expect(
      screen.getByRole("button", { name: "Search markets", hidden: true }),
    ).not.toHaveAttribute("aria-busy");
  });
});
