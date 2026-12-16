"use client";

import { useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@/lib/schemas/dataset";
import { SUGGESTIONS } from "@/lib/chat/suggestions";
import { useChatStream } from "@/lib/chat/use-chat-stream";
import { announcement } from "./announcement";
import { Composer } from "./composer";
import { Turn } from "./turn";

// How far from the bottom still counts as reading the latest text.
const NEAR_BOTTOM = 48;

export function Chat({ dataset }: { dataset: Dataset }) {
  const { turns, status, ask, stop, retry } = useChatStream();
  const region = useRef<HTMLDivElement>(null);
  const following = useRef(true);

  // Follow new text only while the reader is at the bottom.
  useEffect(() => {
    const el = region.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [turns]);

  // A control that just disappeared must not leave focus on the page body.
  const focusConversation = useCallback(
    () => region.current?.focus({ preventScroll: true }),
    [],
  );
  const stopAndFocus = useCallback(() => {
    stop();
    focusConversation();
  }, [stop, focusConversation]);

  // Asking again always follows the new answer, wherever the reader had scrolled.
  const askAndFollow = useCallback(
    (question: string) => {
      following.current = true;
      ask(question);
    },
    [ask],
  );
  const retryAndFollow = useCallback(() => {
    following.current = true;
    retry();
    focusConversation();
  }, [retry, focusConversation]);

  const busy = status === "connecting" || status === "streaming";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
        ref={region}
        onScroll={(event) => {
          const el = event.currentTarget;
          following.current =
            el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM;
        }}
        role="region"
        aria-label="Conversation"
        // A scrollable region must be keyboard reachable.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-4 lg:overflow-y-auto"
      >
        {turns.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-body text-muted">
              Ask about markets, revenue and forecasts. Try one of these.
            </p>
            <ul
              aria-label="Suggested questions"
              className="flex flex-col items-start gap-2"
            >
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion}>
                  <Button
                    className="h-auto py-2 text-left"
                    onClick={() => {
                      askAndFollow(suggestion);
                      focusConversation();
                    }}
                  >
                    {suggestion}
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
              onRetry={index === turns.length - 1 ? retryAndFollow : undefined}
            />
          ))
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement(turns.at(-1))}
      </p>
      <Composer
        busy={busy}
        onAsk={askAndFollow}
        onStop={stopAndFocus}
        onSettle={focusConversation}
      />
    </div>
  );
}
