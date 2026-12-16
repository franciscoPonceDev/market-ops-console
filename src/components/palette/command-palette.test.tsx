import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { input } from "@/components/chat/chat-test-utils";
import {
  openPalette,
  palette,
  queryPalette,
  renderHome,
  search,
  trigger,
} from "./palette-test-utils";

const closed = () => waitFor(() => expect(queryPalette()).toBeNull());

describe("Command palette: opening and closing", () => {
  it("opens from the header button with the search focused", async () => {
    const { user } = renderHome();
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger());
    await screen.findByRole("dialog", { name: "Command palette" });
    expect(search()).toHaveFocus();
  });

  it.each(["{Control>}k{/Control}", "{Meta>}k{/Meta}"])(
    "toggles with %s",
    async (keys) => {
      const { user } = renderHome();
      await user.keyboard(keys);
      await screen.findByRole("dialog", { name: "Command palette" });
      await user.keyboard(keys);
      await closed();
    },
  );

  it.each([
    "{Control>}{Shift>}K{/Shift}{/Control}",
    "{Control>}{Alt>}k{/Alt}{/Control}",
  ])("leaves %s alone", async (keys) => {
    const { user } = renderHome();
    await openPalette(user);
    await user.keyboard("{Escape}");
    await closed();
    await user.keyboard(keys);
    expect(queryPalette()).toBeNull();
  });

  it.each([
    ["Escape", "{Escape}"],
    ["Ctrl+K", "{Control>}k{/Control}"],
  ])("gives focus back on %s", async (_, keys) => {
    const { user } = renderHome();
    await user.click(input());
    await openPalette(user);
    await user.keyboard(keys);
    await closed();
    expect(input()).toHaveFocus();

    await user.click(trigger());
    await screen.findByRole("dialog", { name: "Command palette" });
    await user.keyboard(keys);
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it("gives focus back after an outside click", async () => {
    const { user } = renderHome();
    await user.click(input());
    await openPalette(user);
    const overlay = palette().previousElementSibling;
    if (!overlay) throw new Error("no overlay");
    await user.click(overlay);
    await closed();
    expect(input()).toHaveFocus();
  });

  it("starts empty each time it opens", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "germ");
    await user.keyboard("{Escape}");
    await closed();
    await openPalette(user);
    expect(search()).toHaveValue("");
  });
});
