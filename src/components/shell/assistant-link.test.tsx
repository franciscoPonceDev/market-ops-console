import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./app-header";
import { AppShell } from "./app-shell";

function renderShell() {
  return render(
    <AppShell header={<AppHeader />} assistant={<p>Stand-in body</p>}>
      <p>Main content</p>
    </AppShell>,
  );
}

describe("The header's Assistant link", () => {
  it("is a plain link to the assistant, outside any navigation", () => {
    renderShell();
    const link = screen.getByRole("link", { name: "Assistant" });
    expect(link).toHaveAttribute("href", "#assistant");
    expect(link.closest("nav")).toBeNull();
  });

  it("expands a collapsed assistant and moves focus to it", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(
      screen.getByRole("button", { name: "Collapse assistant" }),
    );
    expect(screen.getByText("Stand-in body")).not.toBeVisible();

    await user.click(screen.getByRole("link", { name: "Assistant" }));

    expect(screen.getByText("Stand-in body")).toBeVisible();
    expect(
      screen.getByRole("complementary", { name: "Assistant" }),
    ).toHaveFocus();
  });

  it("adds no history entry, which the router couldn't go back through", async () => {
    const user = userEvent.setup();
    renderShell();
    const before = window.history.length;
    for (const name of [
      "Assistant",
      "Skip to assistant",
      "Skip to main content",
    ])
      await user.click(screen.getByRole("link", { name }));
    expect(window.history.length).toBe(before);
    expect(window.location.hash).toBe("");
    expect(screen.getByRole("main")).toHaveFocus();
  });
});
