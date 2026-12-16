"use client";

import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@/lib/schemas/dataset";
import { SUGGESTIONS } from "@/lib/chat/suggestions";
import { useChatStream } from "@/lib/chat/use-chat-stream";
import { announcement } from "./announcement";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { useFollowBottom } from "./use-follow-bottom";

export function Chat({ dataset }: { dataset: Dataset }) {
  const { turns, status, ask, stop, retry } = useChatStream();
  const region = useRef<HTMLDivElement>(null);
  const { onScroll, follow } = useFollowBottom(region, turns);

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
      follow();
      ask(question);
    },
    [ask, follow],
  );
  const retryAndFollow = useCallback(() => {
    follow();
    retry();
    focusConversation();
  }, [retry, follow, focusConversation]);

  const busy = status === "connecting" || status === "streaming";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
        ref={region}
        onScroll={onScroll}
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
