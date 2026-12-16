import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppShell } from "./app-shell";

function renderShell() {
  return render(
    <AppShell header={<header>Head</header>}>
      <p>Main content</p>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("puts the two skip links first, then header, main and the assistant", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.tab();
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveFocus();
    await user.tab();
    expect(
      screen.getByRole("link", { name: "Skip to assistant" }),
    ).toHaveFocus();
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveAttribute("href", "#main");
    expect(
      screen.getByRole("link", { name: "Skip to assistant" }),
    ).toHaveAttribute("href", "#assistant");
  });

  it("renders main#main as a focus target holding the content", () => {
    renderShell();
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main");
    expect(main).toHaveAttribute("tabindex", "-1");
    expect(main).toHaveTextContent("Main content");
    expect(screen.getByText("Head")).toBeVisible();
  });

  it("owns the panel state: collapsing keeps the body mounted, resizing updates the handle", async () => {
    const user = userEvent.setup();
    renderShell();
    screen.getByRole("separator").focus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("separator")).toHaveAttribute(
      "aria-valuenow",
      "280",
    );
    await user.click(
      screen.getByRole("button", { name: "Collapse assistant" }),
    );
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    expect(
      screen.getByText("Answers to your questions will appear here."),
    ).toBeInTheDocument();
  });
});
