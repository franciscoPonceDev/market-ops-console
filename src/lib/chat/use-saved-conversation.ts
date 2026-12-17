import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { ViewContext } from "@/lib/schemas/chat";
import type { SavedChat } from "@/lib/schemas/chat-history";
import {
  browserStorage,
  deleteAllChats,
  deleteChat,
  readChats,
  saveChat,
  toSavedChat,
  toTurns,
} from "./chat-history";
import { isInProgress, useChatStream, type Turn } from "./use-chat-stream";

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** What changes a saved chat: a turn appearing or settling, not each word. */
const settledKey = (id: string, turns: Turn[]) =>
  `${id}|${turns
    .map((turn) => `${turn.id}:${isInProgress(turn) ? "open" : turn.status}`)
    .join(",")}`;

/** The conversation on screen, kept in the browser's saved chats as it goes. */
export function useSavedConversation({
  now,
  onUnsaved,
}: {
  /** The clock that dates saved chats. */
  now: () => number;
  /** The conversation isn't being saved: storage failed, or the chat was deleted elsewhere. It carries on regardless. */
  onUnsaved: (why: "failed" | "gone") => void;
}) {
  const { turns, busy, ask: send, stop, retry, replace } = useChatStream();
  // Made with the first question, not while rendering, which would differ between the prerender and the browser.
  const [chatId, setChatId] = useState("");
  // Turns up to this id came from a saved chat.
  const [loadedUpTo, setLoadedUpTo] = useState(-1);
  const deleted = useRef(new Set<string>());
  // The date of this chat's copy in storage, as this tab last wrote or opened it.
  const knownCopy = useRef<number | null>(null);
  const savedKey = useRef(settledKey(chatId, turns));

  /** Saves the conversation as it is now. A turn still in progress is saved as stopped. */
  const persist = () => {
    if (deleted.current.has(chatId)) return;
    const storage = browserStorage();
    const stored = readChats(storage);
    const copy = stored.find((chat) => chat.id === chatId);
    // This tab knew a stored copy and it is gone: another tab deleted the chat (or the 50-chat limit dropped it, which looks the same).
    // Either way it is treated as deleted: saving it back would bring the earlier turns back too.
    if (!copy && knownCopy.current !== null) {
      deleted.current.add(chatId);
      onUnsaved("gone");
      return;
    }
    // Another tab has added to this chat. Both versions are kept: this one carries on as a chat of its own.
    const forked = copy && copy.updatedAt !== knownCopy.current;
    const chat = toSavedChat(forked ? newId() : chatId, turns, now());
    if (!chat) return;
    if (!saveChat(storage, chat, stored)) {
      onUnsaved("failed");
      return;
    }
    knownCopy.current = chat.updatedAt;
    if (forked) {
      savedKey.current = settledKey(chat.id, turns);
      setChatId(chat.id);
    }
  };
  /** Keeps what a running answer had so far. A finished chat is already saved, and saving it again would change its date. */
  const persistRunning = () => {
    if (busy) persist();
  };

  // When a question is asked and when its turn settles, never per word.
  const key = settledKey(chatId, turns);
  const saveSettled = useEffectEvent(persist);
  useEffect(() => {
    if (key === savedKey.current) return;
    savedKey.current = key;
    saveSettled();
  }, [key]);

  // A page that is hidden or closing, or a chat that unmounts, keeps a running answer as stopped.
  const saveNow = useEffectEvent(persistRunning);
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    const onPageHide = () => saveNow();
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onHide);
      saveNow();
    };
  }, []);

  /** Shows a conversation as already saved, with `date` as its copy's date, or null if it has none. */
  const load = (id: string, loaded: Turn[], date: number | null) => {
    replace(loaded);
    savedKey.current = settledKey(id, loaded);
    knownCopy.current = date;
    setChatId(id);
    setLoadedUpTo(Math.max(-1, ...loaded.map((turn) => turn.id)));
  };

  const ask = (question: string, context?: ViewContext) => {
    if (!chatId) setChatId(newId());
    send(question, context);
  };
  const startNew = () => {
    persistRunning();
    load(newId(), [], null);
  };
  const open = (chat: SavedChat) => {
    // Already open, perhaps with an answer running, which loading the saved copy would cut off.
    if (chat.id === chatId && chat.updatedAt === knownCopy.current) return;
    persistRunning();
    load(chat.id, toTurns(chat), chat.updatedAt);
  };
  /** Gives back the chat for `restore`, or null if it couldn't be deleted. */
  const remove = (chat: SavedChat): SavedChat | null => {
    if (!deleteChat(browserStorage(), chat.id)) return null;
    // From here on it isn't saved again.
    deleted.current.add(chat.id);
    if (chat.id !== chatId) return chat;
    // The saved copy of a running answer has none of its text yet, so what is on screen is kept.
    const latest = busy ? toSavedChat(chat.id, turns, now()) : null;
    startNew();
    return latest ?? chat;
  };
  /** Says whether it worked. */
  const removeAll = () => {
    if (!deleteAllChats(browserStorage())) return false;
    deleted.current.add(chatId);
    startNew();
    return true;
  };
  /** Puts a removed chat back. Says whether it worked. */
  const restore = (chat: SavedChat) => {
    if (!saveChat(browserStorage(), chat)) return false;
    deleted.current.delete(chat.id);
    return true;
  };

  return {
    turns,
    busy,
    loadedUpTo,
    ask,
    stop,
    retry,
    startNew,
    open,
    remove,
    removeAll,
    restore,
  };
}
