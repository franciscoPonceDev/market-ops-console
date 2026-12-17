import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ChatPanel } from "./chat-panel";
import { PANEL_DEFAULT, PANEL_MAX, PANEL_MIN, PANEL_STEP } from "./panel-width";

function Harness({ startCollapsed = false }: { startCollapsed?: boolean }) {
  const [width, setWidth] = useState(PANEL_DEFAULT);
  const [collapsed, setCollapsed] = useState(startCollapsed);
  return (
    <ChatPanel
      width={width}
      collapsed={collapsed}
      onWidthChange={setWidth}
      onCollapsedChange={setCollapsed}
    >
      <p>Stand-in body</p>
    </ChatPanel>
  );
}

describe("ChatPanel collapse", () => {
  it("is the Assistant landmark with an honest empty state", () => {
    render(<Harness />);
    const aside = screen.getByRole("complementary", { name: "Assistant" });
    expect(aside).toHaveAttribute("id", "assistant");
    expect(aside).toHaveAttribute("tabindex", "-1");
    expect(screen.getByText("Stand-in body")).toBeVisible();
  });

  it("collapses and expands, keeping focus on the same button and the body mounted", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const button = screen.getByRole("button", { name: "Collapse assistant" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", "assistant-body");

    await user.click(button);
    const expand = screen.getByRole("button", { name: "Expand assistant" });
    expect(expand).toBe(button);
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(expand).toHaveFocus();
    const empty = screen.getByText("Stand-in body");
    expect(empty).toBeInTheDocument();
    expect(empty).not.toBeVisible();

    await user.click(expand);
    expect(
      screen.getByRole("button", { name: "Collapse assistant" }),
    ).toHaveFocus();
    expect(empty).toBeVisible();
  });
});

describe("ChatPanel resize handle", () => {
  it("exposes now, min and max and updates on arrow keys", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const handle = screen.getByRole("separator", { name: "Resize assistant" });
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-controls", "assistant");
    expect(handle).toHaveAttribute("aria-valuenow", String(PANEL_DEFAULT));
    expect(handle).toHaveAttribute("aria-valuemin", String(PANEL_MIN));
    expect(handle).toHaveAttribute("aria-valuemax", String(PANEL_MAX));

    handle.focus();
    await user.keyboard("{ArrowLeft}");
    expect(handle).toHaveAttribute(
      "aria-valuenow",
      String(PANEL_DEFAULT + PANEL_STEP),
    );
    await user.keyboard("{End}");
    expect(handle).toHaveAttribute("aria-valuenow", String(PANEL_MAX));
    expect(
      screen
        .getByRole("complementary", { name: "Assistant" })
        .style.getPropertyValue("--panel-w"),
    ).toBe(`${PANEL_MAX}px`);
  });

  it.each(["altKey", "ctrlKey", "metaKey"])(
    "leaves arrow shortcuts with %s to the browser",
    (modifier) => {
      render(<Harness />);
      const handle = screen.getByRole("separator", {
        name: "Resize assistant",
      });
      const notPrevented = fireEvent.keyDown(handle, {
        key: "ArrowLeft",
        [modifier]: true,
      });
      expect(notPrevented).toBe(true);
      expect(handle).toHaveAttribute("aria-valuenow", String(PANEL_DEFAULT));
    },
  );

  it("is gone when collapsed", () => {
    render(<Harness startCollapsed />);
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
  });
});

describe("ChatPanel resize handle clicks", () => {
  const widthOf = () =>
    screen
      .getByRole("separator", { name: "Resize assistant" })
      .getAttribute("aria-valuenow");

  it("steps through the presets on a click without a drag", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const handle = screen.getByRole("separator", { name: "Resize assistant" });
    await user.click(handle);
    expect(widthOf()).toBe(String(PANEL_MAX));
    await user.click(handle);
    expect(widthOf()).toBe(String(PANEL_MIN));
    await user.click(handle);
    expect(widthOf()).toBe(String(PANEL_DEFAULT));
  });

  it("says in its title that it can be dragged or clicked", () => {
    render(<Harness />);
    expect(
      screen.getByRole("separator", { name: "Resize assistant" }),
    ).toHaveAttribute("title", expect.stringMatching(/drag.*click/i));
  });

  it("doesn't step after a real drag", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const handle = screen.getByRole("separator", { name: "Resize assistant" });
    await user.pointer([
      { keys: "[MouseLeft>]", target: handle, coords: { clientX: 100 } },
      { coords: { clientX: 60 } },
      { keys: "[/MouseLeft]" },
    ]);
    expect(widthOf()).toBe(String(PANEL_DEFAULT + 40));
  });
});

describe("ChatPanel resize handle tremor", () => {
  it("steps on a click whose pointer moved less than the drag threshold, and leaves the width alone while it does", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const handle = screen.getByRole("separator", { name: "Resize assistant" });
    await user.pointer([
      { keys: "[MouseLeft>]", target: handle, coords: { clientX: 100 } },
      { coords: { clientX: 98 } },
      { keys: "[/MouseLeft]" },
    ]);
    expect(handle).toHaveAttribute("aria-valuenow", String(PANEL_MAX));
  });

  it("follows the pointer once it is past the threshold, from where it started", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const handle = screen.getByRole("separator", { name: "Resize assistant" });
    await user.pointer([
      { keys: "[MouseLeft>]", target: handle, coords: { clientX: 100 } },
      { coords: { clientX: 99 } },
      { coords: { clientX: 60 } },
      { keys: "[/MouseLeft]" },
    ]);
    expect(handle).toHaveAttribute("aria-valuenow", String(PANEL_DEFAULT + 40));
  });
});
