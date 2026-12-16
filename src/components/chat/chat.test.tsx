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

describe("Chat while busy", () => {
  it("shows progress, swaps Send for Stop and keeps what is typed on Enter", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    const input = screen.getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    await user.type(input, "First?{Enter}");

    expect(screen.getByText("Working on it…")).toBeVisible();
    expect(screen.getByRole("button", { name: "Stop" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
    expect(input).toBeEnabled();

    await user.type(input, "Second?{Enter}");
    expect(input).toHaveValue("Second?");
    expect(chat.exchanges).toHaveLength(1);

    const first = await exchange();
    first.send({
      type: "done",
      kind: "normal",
      citations: [],
      confidence: "high",
    });
    expect(await screen.findByRole("button", { name: "Send" })).toBeVisible();
    expect(input).toHaveValue("Second?");
  });
});

describe("Chat answer", () => {
  it("renders paragraphs inside the AI surface and shows HTML as text", async () => {
    const user = userEvent.setup();
    const { container } = render(<Chat />);
    await user.type(
      screen.getByRole("textbox", { name: "Ask about the portfolio" }),
      "Q{Enter}",
    );
    const server = await exchange();
    server.send({
      type: "token",
      value: "First part.\n\nSecond <img src=x onerror=alert(1)> part.\n\n",
    });

    const second = await screen.findByText(
      "Second <img src=x onerror=alert(1)> part.",
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByText("Working on it…")).toBeNull();
    expect(screen.getByRole("button", { name: "Stop" })).toBeVisible();
    const first = screen.getByText("First part.");
    expect(first.tagName).toBe("P");
    expect(second.tagName).toBe("P");
    expect(first.parentElement).toBe(second.parentElement);
    expect(screen.getByText("AI-generated")).toBeVisible();
  });
});

describe("Chat stopping", () => {
  it("keeps the partial answer and marks it Stopped", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    await user.type(
      screen.getByRole("textbox", { name: "Ask about the portfolio" }),
      "Q{Enter}",
    );
    (await exchange()).send({ type: "token", value: "Part of it" });
    await screen.findByText("Part of it");

    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(screen.getByText("Stopped")).toBeVisible();
    expect(screen.getByText("Part of it")).toBeVisible();
    expect(screen.getByRole("button", { name: "Send" })).toBeVisible();
  });

  it("says so, outside the AI surface, when stopped before any text", async () => {
    const user = userEvent.setup();
    render(<Chat />);
    await user.type(
      screen.getByRole("textbox", { name: "Ask about the portfolio" }),
      "Q{Enter}",
    );
    await exchange();
    await user.click(screen.getByRole("button", { name: "Stop" }));

    expect(screen.getByText("Stopped before an answer arrived.")).toBeVisible();
    expect(screen.queryByText("AI-generated")).toBeNull();
    expect(screen.queryByText("Working on it…")).toBeNull();
  });
});
