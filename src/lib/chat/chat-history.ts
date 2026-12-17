import {
  savedChatSchema,
  type SavedChat,
  type SavedTurn,
} from "@/lib/schemas/chat-history";
import type { Turn } from "./use-chat-stream";

/** The version is in the key, so a change of shape starts afresh instead of misreading old data. */
export const HISTORY_KEY = "market-ops:chat-history:v1";
export const CHAT_LIMIT = 50;

/** The browser's storage, or null where it is blocked. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The stored text, or null. Never throws. */
function readRaw(storage: Storage | null): string | null {
  try {
    return storage?.getItem(HISTORY_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Turns stored text into chats, newest first. A chat that can't be read is skipped alone. */
export function parseChats(raw: string | null): SavedChat[] {
  if (!raw) return [];
  let found: unknown;
  try {
    found = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(found)) return [];
  const chats: SavedChat[] = [];
  for (const entry of found) {
    const parsed = savedChatSchema.safeParse(entry);
    if (parsed.success) chats.push(parsed.data);
  }
  return newestFirst(chats).slice(0, CHAT_LIMIT);
}

const newestFirst = (chats: SavedChat[]) =>
  [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

export const readChats = (storage: Storage | null) =>
  parseChats(readRaw(storage));

/** The chats without their oldest, but never without `keep`. The same list when there is nothing to drop. */
function dropOldest(chats: SavedChat[], keep?: string): SavedChat[] {
  const oldest = chats.findLast((chat) => chat.id !== keep);
  return oldest ? chats.filter((chat) => chat !== oldest) : chats;
}

/** Says whether it worked. Over the limit or when storage is full, the oldest chats go first, but never the one being saved. */
function write(
  storage: Storage | null,
  chats: SavedChat[],
  keep?: string,
): boolean {
  if (!storage) return false;
  let rest = newestFirst(chats);
  while (rest.length > CHAT_LIMIT) rest = dropOldest(rest, keep);
  for (;;) {
    try {
      storage.setItem(HISTORY_KEY, JSON.stringify(rest));
      notify();
      return true;
    } catch (error) {
      // A blocked storage fails the same way however little is written.
      if (!(error instanceof DOMException) || error.name === "SecurityError")
        return false;
      const fewer = dropOldest(rest, keep);
      if (fewer === rest) return false;
      rest = fewer;
    }
  }
}

/** Adds to what is stored now, so what another tab saved meanwhile is kept. Pass `stored` only if it was read just before. */
export function saveChat(
  storage: Storage | null,
  chat: SavedChat,
  stored = readChats(storage),
): boolean {
  if (!storage) return false;
  const others = stored.filter(({ id }) => id !== chat.id);
  return write(storage, [chat, ...others], chat.id);
}

export function deleteChat(storage: Storage | null, id: string): boolean {
  if (!storage) return false;
  try {
    // If the list can't be read, writing it back would lose the other chats.
    storage.getItem(HISTORY_KEY);
  } catch {
    return false;
  }
  return write(
    storage,
    readChats(storage).filter((chat) => chat.id !== id),
  );
}

export function deleteAllChats(storage: Storage | null): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(HISTORY_KEY);
  } catch {
    return false;
  }
  notify();
  return true;
}

/** The first question names the chat. */
export const chatTitle = (chat: SavedChat) => chat.turns[0]?.question ?? "";

/** What is saved of a turn. One still in progress is saved as stopped. */
function toSavedTurn(turn: Turn): SavedTurn {
  const { id, question, context, text } = turn;
  const base = { id, question, context, text };
  switch (turn.status) {
    case "done":
      return {
        ...base,
        status: "done",
        kind: turn.kind,
        citations: turn.citations,
        confidence: turn.confidence,
      };
    case "error":
      return { ...base, status: "error", message: turn.message };
    default:
      return { ...base, status: "aborted" };
  }
}

/** Null for a chat with nothing asked yet: there is nothing to save. */
export function toSavedChat(
  id: string,
  turns: Turn[],
  updatedAt: number,
): SavedChat | null {
  const [first, ...rest] = turns.map(toSavedTurn);
  return first ? { id, updatedAt, turns: [first, ...rest] } : null;
}

/** The turns of a saved chat, as the conversation shows them. */
export function toTurns(chat: SavedChat): Turn[] {
  return chat.turns.map((turn) => ({ ...turn, context: turn.context }));
}

// What the hook below listens to: writes made in this tab. Other tabs send a `storage` event.
const listeners = new Set<() => void>();
function notify() {
  for (const listener of listeners) listener();
}
export function subscribeToHistory(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The stored text itself, which only changes when the history does. */
export const snapshotOfHistory = () => readRaw(browserStorage()) ?? "";
