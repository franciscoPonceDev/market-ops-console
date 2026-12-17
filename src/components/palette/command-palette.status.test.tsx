import { waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { input, withManualChat } from "@/components/chat/chat-test-utils";
import {
  openPalette,
  palette,
  queryPalette,
  renderHome,
  search,
  trigger,
} from "./palette-test-utils";

const { exchange } = withManualChat();

const status = () => within(palette()).getByRole("status");

describe("Command palette: what the status line says", () => {
  it("offers the assistant when only the ask option matches", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "why is it down");
    expect(status()).toHaveTextContent(
      "No places match. Press Enter to ask the assistant.",
    );
  });

  it("counts what matches and says the assistant can be asked too", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "germany");
    expect(status()).toHaveTextContent("1 result, or ask the assistant");
  });

  it("doesn't promise an answer while the assistant is busy", async () => {
    const { user } = renderHome();
    await user.type(input(), "first{Enter}");
    await exchange();
    await openPalette(user);
    await user.type(search(), "why is it down");
    expect(status()).toHaveTextContent("The assistant is still answering.");
    expect(status()).not.toHaveTextContent("Press Enter");
    await user.clear(search());
    await user.type(search(), "germany");
    expect(status()).not.toHaveTextContent("ask the assistant");
  });
});

describe("Command palette: the Close button", () => {
  it("closes the palette and returns focus to the search button", async () => {
    const { user } = renderHome();
    await user.click(trigger());
    await waitFor(() => expect(search()).toHaveFocus());
    await user.click(within(palette()).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(queryPalette()).toBeNull());
    expect(trigger()).toHaveFocus();
  });
});
