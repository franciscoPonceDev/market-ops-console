import { beforeEach, describe, expect, it } from "vitest";
import type { SavedChat } from "@/lib/schemas/chat-history";
import {
  CHAT_LIMIT,
  HISTORY_KEY,
  chatTitle,
  deleteAllChats,
  deleteChat,
  readChats,
  saveChat,
} from "./chat-history";

const chat = (
  id: string,
  updatedAt: number,
  question = `Q ${id}`,
): SavedChat => ({
  id,
  updatedAt,
  turns: [{ id: 0, question, text: "A", status: "aborted" }],
});

/** A Storage that can be told to refuse writes. */
class FakeStorage implements Storage {
  items = new Map<string, string>();
  /** Writes fail while the value is longer than this. */
  maxLength = Infinity;
  blocked = false;
  get length() {
    return this.items.size;
  }
  clear() {
    this.items.clear();
  }
  getItem(key: string) {
    if (this.blocked) throw new DOMException("blocked", "SecurityError");
    return this.items.get(key) ?? null;
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.blocked) throw new DOMException("blocked", "SecurityError");
    if (value.length > this.maxLength)
      throw new DOMException("full", "QuotaExceededError");
    this.items.set(key, value);
  }
}

let storage: FakeStorage;
beforeEach(() => {
  storage = new FakeStorage();
});

describe("saved chats", () => {
  it("round-trip, newest first", () => {
    expect(saveChat(storage, chat("a", 1))).toBe(true);
    expect(saveChat(storage, chat("b", 3))).toBe(true);
    expect(saveChat(storage, chat("c", 2))).toBe(true);
    expect(readChats(storage).map((c) => c.id)).toEqual(["b", "c", "a"]);
    expect(readChats(storage)[0]).toEqual(chat("b", 3));
  });

  it("saving a chat again replaces it", () => {
    saveChat(storage, chat("a", 1, "old"));
    saveChat(storage, chat("a", 2, "new"));
    expect(readChats(storage)).toEqual([chat("a", 2, "new")]);
  });

  it("give an empty list when nothing is stored or it can't be read", () => {
    expect(readChats(storage)).toEqual([]);
    for (const junk of ["not json", "{}", "null", "42"]) {
      storage.items.set(HISTORY_KEY, junk);
      expect(readChats(storage)).toEqual([]);
    }
    storage.blocked = true;
    expect(readChats(storage)).toEqual([]);
    expect(readChats(null)).toEqual([]);
  });

  it("lose only the bad chat when one can't be read", () => {
    storage.items.set(
      HISTORY_KEY,
      JSON.stringify([chat("a", 1), { id: 5 }, chat("c", 3)]),
    );
    expect(readChats(storage).map((c) => c.id)).toEqual(["c", "a"]);
  });

  it("keep only the newest 50", () => {
    for (let i = 0; i < CHAT_LIMIT + 5; i++)
      saveChat(storage, chat(`c${i}`, i));
    const chats = readChats(storage);
    expect(chats).toHaveLength(CHAT_LIMIT);
    expect(chats[0]?.id).toBe(`c${CHAT_LIMIT + 4}`);
    expect(chats.at(-1)?.id).toBe("c5");
  });

  it("keep the chat being saved even when it is older than 50 others", () => {
    for (let i = 1; i <= CHAT_LIMIT; i++) saveChat(storage, chat(`c${i}`, i));
    expect(saveChat(storage, chat("restored", 0))).toBe(true);
    const ids = readChats(storage).map((c) => c.id);
    expect(ids).toHaveLength(CHAT_LIMIT);
    expect(ids).toContain("restored");
    expect(ids).not.toContain("c1");
  });

  it("don't lose a chat another tab saved meanwhile", () => {
    saveChat(storage, chat("mine", 1));
    // Another tab writes straight to storage.
    storage.items.set(
      HISTORY_KEY,
      JSON.stringify([chat("mine", 1), chat("theirs", 2)]),
    );
    saveChat(storage, chat("mine", 3));
    expect(readChats(storage).map((c) => c.id)).toEqual(["mine", "theirs"]);
  });

  it("delete one, or all, re-reading first", () => {
    saveChat(storage, chat("a", 1));
    saveChat(storage, chat("b", 2));
    storage.items.set(
      HISTORY_KEY,
      JSON.stringify([chat("a", 1), chat("b", 2), chat("c", 3)]),
    );
    expect(deleteChat(storage, "b")).toBe(true);
    expect(readChats(storage).map((c) => c.id)).toEqual(["c", "a"]);
    expect(deleteAllChats(storage)).toBe(true);
    expect(readChats(storage)).toEqual([]);
  });
});

describe("saving when storage refuses", () => {
  it("reports a blocked storage instead of throwing", () => {
    storage.blocked = true;
    expect(saveChat(storage, chat("a", 1))).toBe(false);
    expect(deleteChat(storage, "a")).toBe(false);
    expect(saveChat(null, chat("a", 1))).toBe(false);
  });

  it("drops the oldest chats to make room, and keeps the new one", () => {
    for (let i = 0; i < 6; i++) saveChat(storage, chat(`c${i}`, i));
    const one = JSON.stringify([chat("c5", 5)]).length;
    storage.maxLength = one * 3;
    expect(saveChat(storage, chat("new", 100))).toBe(true);
    const ids = readChats(storage).map((c) => c.id);
    expect(ids[0]).toBe("new");
    expect(ids.length).toBeLessThan(6);
    expect(ids).not.toContain("c0");
  });

  it("reports failure when even the new chat alone doesn't fit", () => {
    saveChat(storage, chat("a", 1));
    storage.maxLength = 5;
    expect(saveChat(storage, chat("b", 2))).toBe(false);
  });
});

describe("chatTitle", () => {
  it("is the first question", () => {
    expect(chatTitle(chat("a", 1, "Why did Germany dip?"))).toBe(
      "Why did Germany dip?",
    );
  });
});
