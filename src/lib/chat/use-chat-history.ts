import { useMemo, useSyncExternalStore } from "react";
import type { SavedChat } from "@/lib/schemas/chat-history";
import {
  parseChats,
  snapshotOfHistory,
  subscribeToHistory,
} from "./chat-history";

/**
 * The saved chats, newest first. Empty on the server and while hydrating, so the page
 * matches its prerender, and kept up to date by this tab's writes and other tabs' `storage` events.
 */
export function useChatHistory(): SavedChat[] {
  const raw = useSyncExternalStore(
    subscribeToHistory,
    snapshotOfHistory,
    () => "",
  );
  return useMemo(() => parseChats(raw), [raw]);
}
