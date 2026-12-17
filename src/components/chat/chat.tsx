"use client";

import { ArrowLeft, History, SquarePen } from "lucide-react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useAssistant } from "@/components/shell/assistant-bridge";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@/lib/schemas/dataset";
import { isDemoSuggestion, SUGGESTIONS } from "@/lib/chat/suggestions";
import {
  browserStorage,
  deleteAllChats,
  deleteChat,
  readChats,
  saveChat,
  toSavedChat,
  toTurns,
} from "@/lib/chat/chat-history";
import { useChatHistory } from "@/lib/chat/use-chat-history";
import {
  isInProgress,
  useChatStream,
  type Turn as TurnData,
} from "@/lib/chat/use-chat-stream";
import type { SavedChat } from "@/lib/schemas/chat-history";
import { toViewContext } from "@/lib/chat/view-context";
import { readViewParams } from "@/lib/use-view-params";
import { announcement } from "./announcement";
import { ChatHistoryList } from "./chat-history-list";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { useFollowBottom } from "./use-follow-bottom";

type Notice =
  // These two hold the only copy of the chat, for Undo.
  | { kind: "deleted" | "not-restored"; chat: SavedChat }
  | { kind: "restored" | "all-deleted" | "unsaved" | "failed" };

const NOTICES: Record<Notice["kind"], string> = {
  deleted: "Chat deleted.",
  "not-restored": "Couldn't update the saved chats.",
  restored: "Chat restored.",
  "all-deleted": "All chats deleted.",
  unsaved: "This chat couldn't be saved in this browser.",
  failed: "Couldn't update the saved chats.",
};

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** What changes a saved chat: a turn appearing or settling, not each word. */
const settledKey = (id: string, turns: TurnData[]) =>
  `${id}|${turns
    .map((turn) => `${turn.id}:${isInProgress(turn) ? "open" : turn.status}`)
    .join(",")}`;

/** Listens to the saved chats only while they are shown: each render reads all of them from storage, and an answer renders per word. */
function SavedChats(
  props: Omit<ComponentProps<typeof ChatHistoryList>, "chats">,
) {
  return <ChatHistoryList chats={useChatHistory()} {...props} />;
}

export function Chat({
  dataset,
  contextChip,
  now = Date.now,
}: {
  dataset: Dataset;
  /** Says what the next question is about. */
  contextChip?: ReactNode;
  /** The clock that dates saved chats. */
  now?: () => number;
}) {
  const contextId = useId();
  const { turns, busy, ask, stop, retry, replace } = useChatStream();
  // Made with the first question, not while rendering, which would differ between the prerender and the browser.
  const [chatId, setChatId] = useState("");
  const [view, setView] = useState<"chat" | "history">("chat");
  const [notice, setNotice] = useState<Notice | null>(null);
  // Turns up to this id came from a saved chat, so nothing about them is announced.
  const [loadedUpTo, setLoadedUpTo] = useState(-1);
  const deleted = useRef(new Set<string>());
  // The date of this chat's copy in storage, as this tab last wrote or opened it.
  const knownCopy = useRef<number | null>(null);
  const savedKey = useRef(settledKey(chatId, turns));
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const composerInput = useRef<HTMLTextAreaElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { onScroll, follow } = useFollowBottom(
    region,
    content,
    turns.length > 0,
  );

  // A control that just disappeared must not leave focus on the page body.
  // Stable, because the composer's effect depends on it.
  const focusConversation = useCallback(
    () => region.current?.focus({ preventScroll: true }),
    [],
  );
  const stopAndFocus = () => {
    stop();
    focusConversation();
  };

  /** Saves the conversation as it is now. A turn still in progress is saved as stopped. */
  const persist = (id: string, current: TurnData[]) => {
    if (deleted.current.has(id)) return;
    const storage = browserStorage();
    const stored = readChats(storage);
    const copy = stored.find((chat) => chat.id === id);
    // Another tab has added to this chat. Both versions are kept: this one carries on as a chat of its own.
    const forked = copy && copy.updatedAt !== knownCopy.current;
    const chat = toSavedChat(forked ? newId() : id, current, now());
    if (!chat) return;
    if (!saveChat(storage, chat, stored)) {
      setNotice({ kind: "unsaved" });
      return;
    }
    knownCopy.current = chat.updatedAt;
    if (forked) {
      savedKey.current = settledKey(chat.id, current);
      setChatId(chat.id);
    }
  };

  // When a question is asked and when its turn settles, never per word.
  const key = settledKey(chatId, turns);
  const saveSettled = useEffectEvent(() => persist(chatId, turns));
  useEffect(() => {
    if (key === savedKey.current) return;
    savedKey.current = key;
    saveSettled();
  }, [key]);

  // A page that is hidden or closing, or a chat that unmounts, keeps a running answer as stopped.
  // A finished chat is already saved, and saving it again would change its date.
  const saveNow = useEffectEvent(() => {
    if (busy) persist(chatId, turns);
  });
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", onHide);
      saveNow();
    };
  }, []);

  const showChat = () => flushSync(() => setView("chat"));
  /** Leaves this conversation. What an answer in progress had so far is saved first. */
  const leave = () => {
    if (busy) persist(chatId, turns);
  };
  /** Shows a conversation as already saved, with `date` as its copy's date, or null if it has none. */
  const load = (id: string, loaded: TurnData[], date: number | null) => {
    replace(loaded);
    savedKey.current = settledKey(id, loaded);
    knownCopy.current = date;
    setChatId(id);
    setLoadedUpTo(Math.max(-1, ...loaded.map((turn) => turn.id)));
  };
  const startNew = (keepNotice = false) => {
    load(newId(), [], null);
    if (!keepNotice) setNotice(null);
  };
  const newChat = () => {
    if (view === "chat" && turns.length === 0) return;
    leave();
    startNew();
    showChat();
    composerInput.current?.focus();
  };
  const openChat = (chat: SavedChat) => {
    // Already open, perhaps with an answer running, which loading the saved copy would cut off.
    if (chat.id === chatId && chat.updatedAt === knownCopy.current) {
      setNotice(null);
      showChat();
      focusConversation();
      return;
    }
    leave();
    load(chat.id, toTurns(chat), chat.updatedAt);
    setNotice(null);
    showChat();
    focusConversation();
  };
  const removeChat = (chat: SavedChat) => {
    if (!deleteChat(browserStorage(), chat.id)) {
      setNotice({ kind: "failed" });
      return false;
    }
    deleted.current.add(chat.id);
    // The saved copy of a running answer has none of its text yet, so Undo gets what is on screen.
    const running = busy && chat.id === chatId;
    const latest = running ? toSavedChat(chat.id, turns, now()) : null;
    if (chat.id === chatId) startNew(true);
    setNotice({ kind: "deleted", chat: latest ?? chat });
    return true;
  };
  const removeAll = () => {
    if (!deleteAllChats(browserStorage())) {
      setNotice({ kind: "failed" });
      return false;
    }
    deleted.current.add(chatId);
    startNew(true);
    setNotice({ kind: "all-deleted" });
    return true;
  };
  const undo = (chat: SavedChat) => {
    if (!saveChat(browserStorage(), chat)) {
      setNotice({ kind: "not-restored", chat });
      return;
    }
    deleted.current.delete(chat.id);
    setNotice({ kind: "restored" });
    // The button that was pressed is gone.
    (view === "history" ? historyHeading.current : region.current)?.focus({
      preventScroll: true,
    });
  };
  const showHistory = () => {
    setView("history");
    setNotice((current) => (current && "chat" in current ? current : null));
  };
  // Focus follows the view: the heading on arrival.
  useEffect(() => {
    if (view === "history") historyHeading.current?.focus();
  }, [view]);
  const back = () => {
    setView("chat");
    setNotice(null);
    historyButton.current?.focus();
  };

  // Asking again always follows the new answer, wherever the reader had scrolled.
  const askAndFollow = (question: string) => {
    follow();
    setNotice(null);
    if (!chatId) setChatId(newId());
    ask(question, toViewContext(dataset, readViewParams()));
  };
  // A question asked from elsewhere on the page brings the conversation along.
  const askFromOutside = useEffectEvent((question: string) => {
    // Rendered now, so the new question can be scrolled to.
    flushSync(() => {
      setView("chat");
      askAndFollow(question);
    });
    focusConversation();
    // Below the dashboard on narrow screens, where focusing alone shows nothing,
    // and the page scrolls there, not the conversation.
    region.current?.scrollIntoView({ block: "nearest" });
    content.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  });
  const { register, setBusy } = useAssistant();
  useEffect(() => register((question) => askFromOutside(question)), [register]);
  useEffect(() => setBusy(busy), [busy, setBusy]);

  const retryAndFollow = () => {
    follow();
    retry();
    focusConversation();
  };

  const last = turns.at(-1);
  const announced = last && last.id > loadedUpTo ? last : undefined;
  const title = turns[0]?.question ?? "";
  const notYetAsked = view === "chat" && turns.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center gap-1">
        {view === "history" ? (
          <>
            <Button
              variant="ghost"
              shape="icon"
              aria-label="Back"
              title="Back"
              onClick={back}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Button>
            <h3
              ref={historyHeading}
              tabIndex={-1}
              className="min-w-0 flex-1 text-body font-semibold text-ink outline-none"
            >
              Chat history
            </h3>
          </>
        ) : (
          <p
            data-testid="chat-title"
            title={title || undefined}
            className="min-w-0 flex-1 truncate text-body font-medium text-ink"
          >
            {title || "New chat"}
          </p>
        )}
        <Button
          variant="ghost"
          shape="icon"
          aria-label="New chat"
          title="New chat"
          aria-disabled={notYetAsked || undefined}
          onClick={newChat}
        >
          <SquarePen aria-hidden="true" className="size-4" />
        </Button>
        <Button
          ref={historyButton}
          variant="ghost"
          shape="icon"
          aria-expanded={view === "history"}
          aria-label="Chat history"
          title="Chat history"
          onClick={view === "history" ? back : showHistory}
        >
          <History aria-hidden="true" className="size-4" />
        </Button>
      </div>
      {view === "history" ? (
        <SavedChats
          headingRef={historyHeading}
          onOpen={openChat}
          onDelete={removeChat}
          onDeleteAll={removeAll}
        />
      ) : null}
      <div
        hidden={view === "history"}
        className="flex min-h-0 flex-1 flex-col gap-3"
      >
        <div
          ref={region}
          onScroll={onScroll}
          role="region"
          aria-label="Conversation"
          // A scrollable region must be keyboard reachable.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="min-h-0 flex-1 lg:overflow-y-auto"
        >
          <div ref={content} className="flex flex-col gap-4">
            {turns.length === 0 ? (
              <div className="flex flex-col gap-3">
                <p className="text-body text-muted">
                  Ask about markets, revenue and forecasts. Try one of these.
                </p>
                <ul
                  aria-label="Suggested questions"
                  className="flex flex-col gap-2"
                >
                  {SUGGESTIONS.map((suggestion) => (
                    <li key={suggestion}>
                      <Button
                        variant={
                          isDemoSuggestion(suggestion) ? "subtle" : "quiet"
                        }
                        className="h-auto w-full py-2"
                        onClick={() => {
                          askAndFollow(suggestion);
                          focusConversation();
                        }}
                      >
                        <span className="w-full text-left">{suggestion}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              turns.map((turn, index) => (
                <Turn
                  key={turn.id}
                  turn={turn}
                  dataset={dataset}
                  onRetry={
                    index === turns.length - 1 ? retryAndFollow : undefined
                  }
                />
              ))
            )}
          </div>
        </div>
        <Composer
          chip={
            contextChip ? <div id={contextId}>{contextChip}</div> : undefined
          }
          inputRef={composerInput}
          describedBy={contextChip ? contextId : undefined}
          busy={busy}
          onAsk={askAndFollow}
          onStop={stopAndFocus}
          onSettle={focusConversation}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* The one status message. Quiet unless a notice is showing, and never part of the conversation. */}
        <p
          role="status"
          className={notice ? "min-w-0 flex-1 text-body text-ink" : "sr-only"}
        >
          <span className="sr-only">{announcement(announced)}</span>
          {notice ? NOTICES[notice.kind] : null}
        </p>
        {notice && "chat" in notice ? (
          <Button onClick={() => undo(notice.chat)}>Undo</Button>
        ) : null}
      </div>
    </div>
  );
}
