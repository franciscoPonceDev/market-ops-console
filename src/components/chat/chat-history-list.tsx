"use client";

import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { chatTitle } from "@/lib/chat/chat-history";
import type { SavedChat } from "@/lib/schemas/chat-history";

const SAVED_AT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** A short date and time, such as "17 Dec, 14:05", in the reader's time zone. */
export const formatSavedAt = (ms: number) => SAVED_AT.format(ms);

/** The saved chats, in place of the conversation. */
export function ChatHistoryList({
  chats,
  headingRef,
  onOpen,
  onDelete,
  onDeleteAll,
  onBack,
}: {
  chats: SavedChat[];
  /** Where focus goes on arrival and when nothing else is left to land on. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  onOpen: (chat: SavedChat) => void;
  onDelete: (chat: SavedChat) => void;
  onDeleteAll: () => void;
  onBack: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const deleteAll = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // Which row to focus once the list has redrawn without the deleted one.
  const landOn = useRef<number | null>(null);
  useEffect(() => {
    const index = landOn.current;
    if (index === null) return;
    landOn.current = null;
    (
      rows.current[Math.min(index, chats.length - 1)] ?? headingRef.current
    )?.focus();
  }, [chats, headingRef]);

  // After Cancel, the button that opened the question is back and takes focus.
  const cancelled = useRef(false);
  useEffect(() => {
    if (confirming) cancel.current?.focus();
    else if (cancelled.current) {
      cancelled.current = false;
      deleteAll.current?.focus();
    }
  }, [confirming]);

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onBack} className="hover:bg-hover">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back
        </Button>
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 flex-1 text-lead font-semibold text-ink outline-none"
        >
          Chat history
        </h3>
      </div>
      {chats.length === 0 ? (
        <p className="text-body text-muted">No saved chats yet.</p>
      ) : (
        <ul aria-label="Saved chats" className="flex flex-col gap-2">
          {chats.map((chat, index) => (
            <li
              key={chat.id}
              className="flex items-stretch rounded-control border border-line transition-colors hover:bg-hover"
            >
              <button
                type="button"
                ref={(el) => {
                  rows.current[index] = el;
                }}
                onClick={() => onOpen(chat)}
                className="flex min-h-8 min-w-0 flex-1 flex-col items-start gap-0.5 rounded-control px-3 py-2 text-left"
              >
                <span className="w-full break-words text-body font-medium text-ink">
                  {chatTitle(chat)}
                </span>
                <time
                  dateTime={new Date(chat.updatedAt).toISOString()}
                  className="text-caption text-muted"
                >
                  {formatSavedAt(chat.updatedAt)}
                </time>
              </button>
              <Button
                variant="ghost"
                aria-label={`Delete chat: ${chatTitle(chat)}`}
                title="Delete chat"
                onClick={() => {
                  landOn.current = index;
                  onDelete(chat);
                }}
                className="self-center px-2 hover:bg-hover"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {chats.length > 0 ? (
        confirming ? (
          <div
            role="group"
            aria-label="Confirm"
            className="flex flex-col gap-2 rounded-card border border-line bg-sunken p-3"
          >
            <p className="text-body text-ink">
              {`Delete all ${chats.length} ${chats.length === 1 ? "chat" : "chats"}? This can't be undone.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                ref={cancel}
                onClick={() => {
                  setConfirming(false);
                  cancelled.current = true;
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setConfirming(false);
                  onDeleteAll();
                  landOn.current = 0;
                }}
              >
                Yes, delete all
              </Button>
            </div>
          </div>
        ) : (
          <Button
            ref={deleteAll}
            variant="subtle"
            className="self-start"
            onClick={() => setConfirming(true)}
          >
            Delete all
          </Button>
        )
      ) : null}
    </section>
  );
}
