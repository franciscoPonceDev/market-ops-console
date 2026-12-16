"use client";

import { createLoader } from "nuqs";
import { useCallback, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@/lib/schemas/dataset";
import { SUGGESTIONS } from "@/lib/chat/suggestions";
import { useChatStream } from "@/lib/chat/use-chat-stream";
import { toViewContext } from "@/lib/chat/view-context";
import { searchParams } from "@/lib/search-params";
import { announcement } from "./announcement";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { useFollowBottom } from "./use-follow-bottom";

// Read once per question, so Chat doesn't re-render when the URL changes.
const loadView = createLoader(searchParams);

export function Chat({
  dataset,
  contextChip,
}: {
  dataset: Dataset;
  /** Says what the next question is about. */
  contextChip?: ReactNode;
}) {
  const contextId = useId();
  const { turns, busy, ask, stop, retry } = useChatStream();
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

  // Asking again always follows the new answer, wherever the reader had scrolled.
  const askAndFollow = (question: string) => {
    follow();
    ask(question, toViewContext(dataset, loadView(window.location.search)));
  };
  const retryAndFollow = () => {
    follow();
    retry();
    focusConversation();
  };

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
                onRetry={
                  index === turns.length - 1 ? retryAndFollow : undefined
                }
              />
            ))
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {announcement(turns.at(-1))}
      </p>
      {contextChip ? <div id={contextId}>{contextChip}</div> : null}
      <Composer
        describedBy={contextChip ? contextId : undefined}
        busy={busy}
        onAsk={askAndFollow}
        onStop={stopAndFocus}
        onSettle={focusConversation}
      />
    </div>
  );
}
