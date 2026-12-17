"use client";

import { ArrowLeft, History, SquarePen } from "lucide-react";
import {
  memo,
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
import { useChatHistory } from "@/lib/chat/use-chat-history";
import { useSavedConversation } from "@/lib/chat/use-saved-conversation";
import type { SavedChat } from "@/lib/schemas/chat-history";
import { toViewContext } from "@/lib/chat/view-context";
import { useStableCallback } from "@/lib/use-stable-callback";
import { readViewParams } from "@/lib/use-view-params";
import { announcement } from "./announcement";
import { ChatHistoryList } from "./chat-history-list";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { useFollowBottom } from "./use-follow-bottom";

type Notice =
  // These two hold the only copy of the chat, for Undo.
  | { kind: "deleted" | "not-restored"; chat: SavedChat }
  | { kind: "restored" | "all-deleted" | "unsaved" | "gone" | "failed" };

const NOTICES: Record<Notice["kind"], string> = {
  deleted: "Chat deleted.",
  "not-restored": "Couldn't update the saved chats.",
  restored: "Chat restored.",
  "all-deleted": "All chats deleted.",
  unsaved: "This chat couldn't be saved in this browser.",
  gone: "This chat was deleted in another tab, so it is no longer saved.",
  failed: "Couldn't update the saved chats.",
};

/**
 * Listens to the saved chats only while they are shown: each render reads all of them from storage.
 * Memoised, because the chat around it renders for every word of a running answer.
 */
const SavedChats = memo(function SavedChats(
  props: Omit<ComponentProps<typeof ChatHistoryList>, "chats">,
) {
  return <ChatHistoryList chats={useChatHistory()} {...props} />;
});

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
  const [view, setView] = useState<"chat" | "history">("chat");
  const [shown, setShown] = useState<{ notice: Notice | null; count: number }>({
    notice: null,
    count: 0,
  });
  const { notice } = shown;
  // Each change counts, so an identical notice changes the text and is announced again.
  const setNotice = useCallback(
    (next: Notice | null | ((current: Notice | null) => Notice | null)) =>
      setShown((now) => {
        const notice = typeof next === "function" ? next(now.notice) : next;
        return notice === now.notice ? now : { notice, count: now.count + 1 };
      }),
    [],
  );
  // The turn status that a notice from the reader's own action replaced. It was heard already, so it stays quiet.
  const [silenced, setSilenced] = useState({ count: 0, key: "" });
  const {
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
  } = useSavedConversation({
    now,
    onUnsaved: (why) =>
      setNotice({ kind: why === "gone" ? "gone" : "unsaved" }),
  });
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

  const showChat = () => flushSync(() => setView("chat"));
  const newChat = () => {
    if (view === "chat" && turns.length === 0) return;
    startNew();
    setNotice(null);
    showChat();
    composerInput.current?.focus();
  };
  // Stable, so the list doesn't render again with each word.
  const openChat = useStableCallback((chat: SavedChat) => {
    open(chat);
    setNotice(null);
    showChat();
    focusConversation();
  });
  const removeChat = useStableCallback((chat: SavedChat) => {
    const removed = remove(chat);
    setNotice(
      removed ? { kind: "deleted", chat: removed } : { kind: "failed" },
    );
    return removed !== null;
  });
  const removeEvery = useStableCallback(() => {
    const worked = removeAll();
    setNotice({ kind: worked ? "all-deleted" : "failed" });
    return worked;
  });
  const undo = (chat: SavedChat) => {
    if (!restore(chat)) {
      setNotice({ kind: "not-restored", chat });
      return;
    }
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
  // Nothing is announced about what came from a saved chat.
  const announced = last && last.id > loadedUpTo ? last : undefined;
  const announcedKey = announced ? `${announced.id}:${announced.status}` : "";
  // Notices that come from the app (unsaved, gone) silence nothing: the turn's status is announced with them.
  if (notice && shown.count !== silenced.count)
    setSilenced({
      count: shown.count,
      key:
        notice.kind === "unsaved" || notice.kind === "gone" ? "" : announcedKey,
    });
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
          onDeleteAll={removeEvery}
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
          {notice
            ? // A trailing no-break space on every other change.
              NOTICES[notice.kind] + (shown.count % 2 ? "\u00a0" : "")
            : null}
          <span className="sr-only">
            {silenced.key && silenced.key === announcedKey
              ? ""
              : announcement(announced)}
          </span>
        </p>
        {notice && "chat" in notice ? (
          <Button onClick={() => undo(notice.chat)}>Undo</Button>
        ) : null}
      </div>
    </div>
  );
}
