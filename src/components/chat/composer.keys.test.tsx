import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Composer } from "./composer";

function setup(props: Partial<Parameters<typeof Composer>[0]> = {}) {
  const onAsk = vi.fn();
  const onStop = vi.fn();
  render(
    <Composer
      busy={false}
      onAsk={onAsk}
      onStop={onStop}
      onSettle={() => {}}
      {...props}
    />,
  );
  return {
    user: userEvent.setup(),
    onAsk,
    onStop,
    box: screen.getByRole("textbox", { name: "Ask about the portfolio" }),
  };
}

describe("the question box", () => {
  it("is a text area that keeps its name", () => {
    const { box } = setup();
    expect(box.tagName).toBe("TEXTAREA");
    expect(box).toHaveAttribute("placeholder", "Ask about the portfolio");
  });

  it("sends on Enter", async () => {
    const { user, onAsk, box } = setup();
    await user.type(box, "Why?{Enter}");
    expect(onAsk).toHaveBeenCalledExactlyOnceWith("Why?");
    expect(box).toHaveValue("");
  });

  it("adds a line on Shift+Enter instead of sending", async () => {
    const { user, onAsk, box } = setup();
    await user.type(box, "One{Shift>}{Enter}{/Shift}Two");
    expect(onAsk).not.toHaveBeenCalled();
    expect(box).toHaveValue("One\nTwo");
    await user.keyboard("{Enter}");
    expect(onAsk).toHaveBeenCalledExactlyOnceWith("One\nTwo");
  });

  it("does nothing on Enter while text is being composed", () => {
    const { onAsk, box } = setup();
    fireEvent.change(box, { target: { value: "にほん" } });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    // Safari reports the end of composition as keyCode 229.
    fireEvent.keyDown(box, { key: "Enter", keyCode: 229 });
    expect(onAsk).not.toHaveBeenCalled();
    expect(box).toHaveValue("にほん");
  });

  it("sends nothing for blank text", async () => {
    const { user, onAsk, box } = setup();
    await user.type(box, "   {Enter}");
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("has a round Send button, which becomes Stop while busy, with a 32px target", async () => {
    const { user, onAsk, box } = setup();
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toHaveClass("min-h-8", "min-w-8", "rounded-pill");
    await user.type(box, "Hi");
    await user.click(send);
    expect(onAsk).toHaveBeenCalledWith("Hi");
  });

  it("shows Stop while busy and calls it once for a double-click", async () => {
    const { user, onStop } = setup({ busy: true });
    await user.dblClick(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("shows what the question is about at the lower left, inside the box", () => {
    setup({ chip: <span>Answering about: Portfolio</span> });
    const chip = screen.getByText("Answering about: Portfolio");
    const box = screen.getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    expect(chip.closest("form")).toContainElement(box);
  });
});
