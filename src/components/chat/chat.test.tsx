import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { SUGGESTIONS } from "@/lib/chat/suggestions";
import { manualChat } from "@/mocks/chat";
import { server } from "@/mocks/server";
import { Chat } from "./chat";

let chat: ReturnType<typeof manualChat>;
beforeEach(() => {
  chat = manualChat();
  server.use(chat.handler);
});

async function exchange(index = 0) {
  return waitFor(() => {
    const found = chat.exchanges[index];
    if (!found) throw new Error(`no request ${index}`);
    return found;
  });
}

describe("Chat empty state", () => {
  it("offers the suggestions as buttons in a list, and asking one sends it", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    const list = screen.getByRole("list", { name: "Suggested questions" });
    const buttons = within(list).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([...SUGGESTIONS]);

    await user.click(buttons[1]!);
    expect((await exchange()).question).toBe(SUGGESTIONS[1]);
  });
});

describe("Chat composer", () => {
  it("asks on Enter, clears the input and shows the question as a heading", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    const input = screen.getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    await user.type(input, "Why did Germany dip?{Enter}");

    expect((await exchange()).question).toBe("Why did Germany dip?");
    expect(input).toHaveValue("");
    expect(
      screen.getByRole("heading", { level: 3, name: "Why did Germany dip?" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("list", { name: "Suggested questions" }),
    ).toBeNull();
  });

  it("ignores blank input", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    const input = screen.getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    await user.type(input, "   {Enter}");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(chat.exchanges).toHaveLength(0);
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    expect(
      screen.getByRole("list", { name: "Suggested questions" }),
    ).toBeVisible();
  });
});
