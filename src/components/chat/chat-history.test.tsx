import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AssistantBridge, useAsker } from "@/components/shell/assistant-bridge";
import {
  deleteChat,
  HISTORY_KEY,
  readChats,
  saveChat,
} from "@/lib/chat/chat-history";
import { Chat } from "./chat";
import {
  ask,
  dataset,
  done,
  input,
  token,
  withManualChat,
} from "./chat-test-utils";

const { exchange } = withManualChat();

/** A clock that moves a minute on every reading. */
function clock(start = Date.UTC(2026, 11, 17, 14, 5)) {
  let t = start;
  return () => (t += 60_000);
}

function setup() {
  const user = userEvent.setup();
  const utils = render(<Chat dataset={dataset} now={clock()} />);
  return { user, ...utils };
}

const historyButton = () =>
  screen.getByRole("button", { name: "Chat history" });
const newChatButton = () => screen.getByRole("button", { name: "New chat" });
const heading = () =>
  screen.getByRole("heading", { level: 3, name: "Chat history" });
const rows = () =>
  within(screen.getByRole("list", { name: "Saved chats" })).getAllByRole(
    "listitem",
  );
const status = () => screen.getByRole("status");

/** Asks and lets the answer finish. */
async function answered(
  user: ReturnType<typeof userEvent.setup>,
  question: string,
  index: number,
  text = `Answer to ${question}`,
) {
  await ask(user, question);
  const server = await exchange(index);
  server.send(token(text), done({ citations: [{ marketId: "de" }] }));
  await screen.findAllByText(text);
  await waitFor(() => expect(status()).toHaveTextContent("Answer ready"));
}

describe("saving", () => {
  it("saves a chat when a question is asked, and again when the answer ends", async () => {
    const { user } = setup();
    await ask(user, "Why did Germany dip?");
    const server = await exchange();
    // Saved at once, so a closed page loses nothing.
    expect(readChats(localStorage)).toHaveLength(1);
    expect(readChats(localStorage)[0]?.turns[0]).toMatchObject({
      question: "Why did Germany dip?",
      status: "aborted",
    });

    server.send(token("Partly "));
    await screen.findByText("Partly");
    // Not on every word.
    expect(readChats(localStorage)[0]?.turns[0]?.text).toBe("");

    server.send(token("so."), done());
    await waitFor(() =>
      expect(readChats(localStorage)[0]?.turns[0]).toMatchObject({
        status: "done",
        text: "Partly so.",
      }),
    );
  });

  it("keeps a chat that is stopped by Stop", async () => {
    const { user } = setup();
    await ask(user, "Q");
    (await exchange()).send(token("Part"));
    await screen.findByText("Part");
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() =>
      expect(readChats(localStorage)[0]?.turns[0]).toMatchObject({
        status: "aborted",
        text: "Part",
      }),
    );
  });

  it("keeps a chat that is stopped by the page going away", async () => {
    const { user, unmount } = setup();
    await ask(user, "Q");
    (await exchange()).send(token("Part"));
    await screen.findByText("Part");
    unmount();
    expect(readChats(localStorage)[0]?.turns[0]).toMatchObject({
      status: "aborted",
      text: "Part",
    });
  });
});

describe("leaving the page with a finished chat", () => {
  it("doesn't save it again, so its date and place in the list stay", async () => {
    const { user, unmount } = setup();
    await answered(user, "Old", 0);
    const before = localStorage.getItem(HISTORY_KEY);
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(localStorage.getItem(HISTORY_KEY)).toBe(before);
    unmount();
    expect(localStorage.getItem(HISTORY_KEY)).toBe(before);
  });
});

describe("chat history view", () => {
  it("lists chats newest first by their first question, with the time", async () => {
    const { user } = setup();
    await answered(user, "First question", 0);
    await user.click(newChatButton());
    await answered(user, "Second question", 1);
    await user.click(historyButton());

    expect(heading()).toBeVisible();
    const [newest, older] = rows();
    expect(newest).toHaveTextContent("Second question");
    expect(older).toHaveTextContent("First question");
    const time = within(newest!).getByText(/^\d{1,2} \w{3}, \d{2}:\d{2}$/);
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime");
    // The conversation is out of the way, and the heading has focus.
    expect(
      screen.queryByRole("region", { name: "Conversation" }),
    ).not.toBeInTheDocument();
    expect(heading()).toHaveFocus();
  });

  it("says when there is nothing saved, and Back returns to the button", async () => {
    const { user } = setup();
    await user.click(historyButton());
    expect(screen.getByText("No saved chats yet.")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Delete all" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("region", { name: "Conversation" })).toBeVisible();
    expect(historyButton()).toHaveFocus();
  });

  it("closes again from the same button", async () => {
    const { user } = setup();
    expect(historyButton()).toHaveAttribute("aria-expanded", "false");
    await user.click(historyButton());
    expect(historyButton()).toHaveAttribute("aria-expanded", "true");
    await user.click(historyButton());
    expect(screen.getByRole("region", { name: "Conversation" })).toBeVisible();
    expect(historyButton()).toHaveFocus();
  });

  it("has no button inside a button", async () => {
    const { user } = setup();
    await answered(user, "Q", 0);
    await user.click(historyButton());
    for (const button of screen.getAllByRole("button"))
      expect(button.querySelector("button")).toBeNull();
  });
});

describe("opening a saved chat", () => {
  it("shows its questions, answers and sources, announces nothing, and carries on", async () => {
    const { user } = setup();
    await answered(user, "One", 0);
    await user.click(newChatButton());
    await answered(user, "Two", 1);
    await user.click(historyButton());
    await user.click(within(rows()[1]!).getByRole("button", { name: /^One/ }));

    const conversation = within(
      screen.getByRole("region", { name: "Conversation" }),
    );
    expect(
      conversation.getByRole("heading", { level: 3, name: "One" }),
    ).toBeVisible();
    expect(conversation.getByText("Answer to One")).toBeVisible();
    expect(conversation.getByText("High confidence")).toBeVisible();
    expect(
      conversation.getByRole("list", { name: "From the dataset" }),
    ).toBeVisible();
    expect(conversation.queryByText("Answer to Two")).toBeNull();
    expect(status()).toHaveTextContent("");

    // The next question continues this chat.
    await ask(user, "Three");
    expect((await exchange(2)).question).toBe("Three");
    await waitFor(() => expect(readChats(localStorage)).toHaveLength(2));
    const continued = readChats(localStorage)[0]!;
    expect(continued.turns.map((t) => t.question)).toEqual(["One", "Three"]);
    expect(status()).toHaveTextContent("Working on it…");
  });

  it("stops an answer that is running, and saves its text as Stopped", async () => {
    const { user } = setup();
    await answered(user, "Old", 0);
    await user.click(newChatButton());
    await ask(user, "Running");
    (await exchange(1)).send(token("Half an answer"));
    await screen.findByText("Half an answer");

    await user.click(historyButton());
    await user.click(within(rows()[1]!).getByRole("button", { name: /^Old/ }));
    await user.click(historyButton());
    await user.click(
      within(rows()[0]!).getByRole("button", { name: /^Running/ }),
    );
    const conversation = within(
      screen.getByRole("region", { name: "Conversation" }),
    );
    expect(conversation.getByText("Half an answer")).toBeVisible();
    expect(conversation.getByText("Stopped")).toBeVisible();
    expect(status()).toHaveTextContent("");
  });
});

describe("a new chat", () => {
  it("shows the suggestions and puts focus in the question box", async () => {
    const { user } = setup();
    await answered(user, "Q", 0);
    await user.click(historyButton());
    await user.click(newChatButton());
    expect(
      screen.getByRole("list", { name: "Suggested questions" }),
    ).toBeVisible();
    expect(input()).toHaveFocus();
  });

  it("does nothing while the chat is already empty", async () => {
    const { user } = setup();
    expect(newChatButton()).toHaveAttribute("aria-disabled", "true");
    await user.click(newChatButton());
    expect(
      screen.getByRole("list", { name: "Suggested questions" }),
    ).toBeVisible();
  });

  it("names the chat after its first question, and 'New chat' when empty", async () => {
    const { user } = setup();
    const title = () => screen.getByTestId("chat-title");
    expect(title()).toHaveTextContent("New chat");
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    await answered(user, "Why did Germany dip?", 0);
    expect(title()).toHaveTextContent("Why did Germany dip?");
  });
});

describe("deleting", () => {
  it("removes one chat, offers Undo, and Undo brings it back", async () => {
    const { user } = setup();
    await answered(user, "First", 0);
    await user.click(newChatButton());
    await answered(user, "Second", 1);
    await user.click(historyButton());

    await user.click(
      screen.getByRole("button", { name: "Delete chat: Second" }),
    );
    expect(rows()).toHaveLength(1);
    expect(readChats(localStorage)).toHaveLength(1);
    expect(status()).toHaveTextContent("Chat deleted.");
    expect(status()).toBeVisible();
    // Focus goes to the row that took its place.
    expect(
      within(rows()[0]!).getByRole("button", { name: /^First/ }),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Second"),
      expect.stringContaining("First"),
    ]);
    expect(readChats(localStorage)).toHaveLength(2);
    expect(status()).not.toHaveTextContent("Chat deleted.");
    expect(document.body).not.toHaveFocus();
  });

  it("puts focus on the heading when the last chat is deleted", async () => {
    const { user } = setup();
    await answered(user, "Only", 0);
    await user.click(historyButton());
    await user.click(screen.getByRole("button", { name: "Delete chat: Only" }));
    expect(screen.getByText("No saved chats yet.")).toBeVisible();
    expect(heading()).toHaveFocus();
  });

  it("leaves a new chat when the open one is deleted, and it doesn't come back when its answer ends", async () => {
    const { user } = setup();
    await ask(user, "Running");
    const server = await exchange();
    server.send(token("Part"));
    await screen.findByText("Part");
    await user.click(historyButton());
    await user.click(
      screen.getByRole("button", { name: "Delete chat: Running" }),
    );
    // The running answer is stopped with the chat, so nothing arrives to save it again.
    await waitFor(() => expect(server.cancelled).toBe(true));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(
      screen.getByRole("list", { name: "Suggested questions" }),
    ).toBeVisible();
    // Give the late events time to arrive.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(readChats(localStorage)).toEqual([]);
  });

  it("doesn't move focus later when a delete failed", async () => {
    const { user } = setup();
    await answered(user, "First", 0);
    await user.click(newChatButton());
    await answered(user, "Second", 1);
    await user.click(historyButton());
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("blocked", "SecurityError");
      });
    const remove = screen.getByRole("button", { name: "Delete chat: Second" });
    await user.click(remove);
    expect(status()).toHaveTextContent("Couldn't update the saved chats.");
    expect(rows()).toHaveLength(2);
    setItem.mockRestore();

    // Something else changes the list afterwards.
    const first = readChats(localStorage).find(
      (chat) => chat.turns[0]?.question === "First",
    );
    act(() => void deleteChat(localStorage, first?.id ?? ""));
    expect(rows()).toHaveLength(1);
    expect(remove).toHaveFocus();
  });

  it("asks before deleting all, and Cancel keeps everything", async () => {
    const { user } = setup();
    await answered(user, "A", 0);
    await user.click(newChatButton());
    await answered(user, "B", 1);
    await user.click(historyButton());

    await user.click(screen.getByRole("button", { name: "Delete all" }));
    expect(
      screen.getByText("Delete all 2 chats? This can't be undone."),
    ).toBeVisible();
    expect(readChats(localStorage)).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(rows()).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Delete all" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Delete all" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete all" }));
    expect(readChats(localStorage)).toEqual([]);
    expect(screen.getByText("No saved chats yet.")).toBeVisible();
    expect(heading()).toHaveFocus();
  });
});

describe("a question from elsewhere", () => {
  it("closes the history and shows the answer", async () => {
    function Elsewhere() {
      const { ask: put } = useAsker();
      return <button onClick={() => put("From the palette")}>Put</button>;
    }
    const user = userEvent.setup();
    render(
      <AssistantBridge onShow={() => {}}>
        <Elsewhere />
        <Chat dataset={dataset} now={clock()} />
      </AssistantBridge>,
    );
    await user.click(historyButton());
    expect(heading()).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Put" }));
    expect((await exchange()).question).toBe("From the palette");
    expect(
      screen.getByRole("heading", { level: 3, name: "From the palette" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { level: 3, name: "Chat history" }),
    ).toBeNull();
  });
});

describe("when saving fails", () => {
  it("says so and carries on", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { user } = setup();
    await ask(user, "Q");
    const server = await exchange();
    server.send(token("Still works"), done());
    expect(await screen.findByText("Still works")).toBeVisible();
    expect(status()).toHaveTextContent("couldn't be saved");
    expect(status()).toBeVisible();
    expect(screen.getAllByRole("status")).toHaveLength(1);
    vi.restoreAllMocks();
  });
});

describe("the open chat in the history", () => {
  it("is returned to with its answer still running", async () => {
    const { user } = setup();
    await ask(user, "Running");
    const server = await exchange();
    server.send(token("Half "));
    await screen.findByText("Half");

    await user.click(historyButton());
    await user.click(
      within(rows()[0]!).getByRole("button", { name: /^Running/ }),
    );
    expect(screen.getByText("Half")).toBeVisible();
    expect(screen.getByRole("region", { name: "Conversation" })).toHaveFocus();

    server.send(token("and half."), done());
    expect(await screen.findByText("Half and half.")).toBeVisible();
    expect(screen.queryByText("Stopped")).toBeNull();
  });

  it("comes back from Undo with the text that had arrived", async () => {
    const { user } = setup();
    await ask(user, "Running");
    (await exchange()).send(token("Half an answer"));
    await screen.findByText("Half an answer");

    await user.click(historyButton());
    await user.click(
      screen.getByRole("button", { name: "Delete chat: Running" }),
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(readChats(localStorage)[0]?.turns[0]).toMatchObject({
      status: "aborted",
      text: "Half an answer",
    });
  });
});

describe("the same chat open in two tabs", () => {
  it("keeps what the other tab added, and saves this tab's version as its own chat", async () => {
    const { user } = setup();
    await answered(user, "Shared", 0);
    const shared = readChats(localStorage)[0]!;
    const theirs = { ...shared.turns[0]!, id: 1, question: "From the other" };
    saveChat(localStorage, {
      ...shared,
      updatedAt: shared.updatedAt + 1,
      turns: [...shared.turns, theirs],
    });

    await answered(user, "From this one", 1);
    const questions = readChats(localStorage).map((chat) =>
      chat.turns.map((turn) => turn.question),
    );
    expect(questions).toEqual([
      ["Shared", "From this one"],
      ["Shared", "From the other"],
    ]);

    // It carries on in its own chat, not another new one.
    await answered(user, "And again", 2);
    expect(readChats(localStorage)).toHaveLength(2);
  });
});

describe("when storage refuses a change", () => {
  const blocked = () => {
    throw new DOMException("blocked", "SecurityError");
  };

  it("keeps focus and the question when deleting all fails", async () => {
    const { user } = setup();
    await answered(user, "A", 0);
    await user.click(historyButton());
    await user.click(screen.getByRole("button", { name: "Delete all" }));
    const removeItem = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation(blocked);
    const yes = screen.getByRole("button", { name: "Yes, delete all" });
    await user.click(yes);
    removeItem.mockRestore();
    expect(status()).toHaveTextContent("Couldn't update the saved chats.");
    expect(yes).toHaveFocus();
  });

  it("lets a failed Undo be tried again", async () => {
    const { user } = setup();
    await answered(user, "A", 0);
    await user.click(historyButton());
    await user.click(screen.getByRole("button", { name: "Delete chat: A" }));
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(blocked);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    setItem.mockRestore();
    expect(status()).toHaveTextContent("Couldn't update the saved chats.");
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(status()).toHaveTextContent("Chat restored.");
    expect(rows()).toHaveLength(1);
  });
});

describe("while an answer streams", () => {
  it("doesn't read the saved chats again for each word", async () => {
    const { user } = setup();
    await ask(user, "Q");
    const server = await exchange();
    server.send(token("One "));
    await screen.findByText("One");
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    server.send(token("two "));
    await screen.findByText("One two");
    expect(getItem).not.toHaveBeenCalled();
    getItem.mockRestore();
  });

  it("leaves the open history alone, and its buttons still act on the latest text", async () => {
    const { user } = setup();
    await ask(user, "Q");
    const server = await exchange();
    server.send(token("One "));
    await screen.findByText("One");
    await user.click(historyButton());
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    server.send(token("two"));
    await screen.findByText("One two");
    expect(getItem).not.toHaveBeenCalled();
    getItem.mockRestore();

    await user.click(screen.getByRole("button", { name: "Delete chat: Q" }));
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(readChats(localStorage)[0]?.turns[0]?.text).toBe("One two");
  });
});

describe("a chat deleted in another tab", () => {
  it("isn't saved back when the reader asks again, and the reader is told once", async () => {
    const { user } = setup();
    await answered(user, "Shared", 0);
    const id = readChats(localStorage)[0]!.id;
    deleteChat(localStorage, id);

    await ask(user, "More");
    await waitFor(() =>
      expect(status()).toHaveTextContent("deleted in another tab"),
    );
    expect(readChats(localStorage)).toEqual([]);

    // The conversation stays, and its next turns aren't saved either.
    const server = await exchange(1);
    server.send(token("Still here"), done());
    expect(await screen.findByText("Still here")).toBeVisible();
    // Asking again clears the notice, and it doesn't come back.
    await ask(user, "Third");
    (await exchange(2)).send(token("Again"), done());
    await screen.findByText("Again");
    expect(readChats(localStorage)).toEqual([]);
    expect(status()).not.toHaveTextContent("deleted in another tab");
  });

  it("isn't saved back when Delete all was done in another tab", async () => {
    const { user } = setup();
    await answered(user, "Shared", 0);
    localStorage.removeItem(HISTORY_KEY);
    await ask(user, "More");
    await waitFor(() =>
      expect(status()).toHaveTextContent("deleted in another tab"),
    );
    expect(readChats(localStorage)).toEqual([]);
  });
});

describe("the open history list", () => {
  it("follows a chat saved by another tab", async () => {
    const { user } = setup();
    await user.click(historyButton());
    expect(screen.queryByRole("list", { name: "Saved chats" })).toBeNull();

    const other = {
      id: "other-tab",
      updatedAt: Date.UTC(2026, 11, 17, 15),
      turns: [
        {
          id: 0,
          question: "Asked elsewhere",
          text: "",
          status: "aborted" as const,
        },
      ],
    };
    act(() => {
      localStorage.setItem(HISTORY_KEY, JSON.stringify([other]));
      window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_KEY }));
    });
    expect(
      await screen.findByRole("button", { name: /^Asked elsewhere/ }),
    ).toBeVisible();
  });
});

describe("the status message and notices", () => {
  it("holds only the notice while one shows, not the last answer too", async () => {
    const { user } = setup();
    await answered(user, "Open", 0);
    saveChat(localStorage, {
      id: "other",
      updatedAt: 1,
      turns: [{ id: 0, question: "Other", text: "", status: "aborted" }],
    });
    expect(status()).toHaveTextContent("Answer ready");
    await user.click(historyButton());
    await user.click(
      screen.getByRole("button", { name: "Delete chat: Other" }),
    );
    expect(status()).toHaveTextContent("Chat deleted.");
    expect(status().textContent).not.toContain("Answer ready");
  });

  it("changes the text for a second identical notice, so it is announced again", async () => {
    const { user } = setup();
    await answered(user, "One", 0);
    await user.click(newChatButton());
    await answered(user, "Two", 1);
    await user.click(historyButton());
    await user.click(screen.getByRole("button", { name: "Delete chat: Two" }));
    const first = status().textContent;
    await user.click(screen.getByRole("button", { name: "Delete chat: One" }));
    expect(status()).toHaveTextContent("Chat deleted.");
    expect(status().textContent).not.toBe(first);
  });

  it("doesn't announce the old answer again when a notice goes away", async () => {
    const { user } = setup();
    await answered(user, "Open", 0);
    saveChat(localStorage, {
      id: "other",
      updatedAt: 1,
      turns: [{ id: 0, question: "Other", text: "", status: "aborted" }],
    });
    await user.click(historyButton());
    await user.click(
      screen.getByRole("button", { name: "Delete chat: Other" }),
    );
    expect(status()).toHaveTextContent("Chat deleted.");
    // Back clears the notice.
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(status().textContent).toBe("");
  });
});

describe("notices from the app don't silence the status", () => {
  it("announces the answer next to 'couldn't be saved' when storage refuses writes", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { user } = setup();
    await ask(user, "Q");
    (await exchange()).send(token("Fine"), done());
    await waitFor(() => expect(status()).toHaveTextContent("Answer ready"));
    expect(status()).toHaveTextContent("couldn't be saved");
    vi.restoreAllMocks();
  });

  it("announces the answer next to a chat deleted in another tab", async () => {
    const { user } = setup();
    await answered(user, "Shared", 0);
    deleteChat(localStorage, readChats(localStorage)[0]!.id);
    await ask(user, "More");
    (await exchange(1)).send(token("Later"), done());
    await screen.findByText("Later");
    await waitFor(() => expect(status()).toHaveTextContent("Answer ready"));
    expect(status()).toHaveTextContent("deleted in another tab");
  });

  it("announces an answer that settles while 'Chat deleted.' shows", async () => {
    const { user } = setup();
    await ask(user, "Running");
    const server = await exchange();
    saveChat(localStorage, {
      id: "other",
      updatedAt: 1,
      turns: [{ id: 0, question: "Other", text: "", status: "aborted" }],
    });
    await user.click(historyButton());
    await user.click(
      screen.getByRole("button", { name: "Delete chat: Other" }),
    );
    expect(status()).toHaveTextContent("Chat deleted.");
    expect(status()).not.toHaveTextContent("Working on it");
    server.send(token("Done"), done());
    await waitFor(() => expect(status()).toHaveTextContent("Answer ready"));
    expect(status()).toHaveTextContent("Chat deleted.");
  });
});
