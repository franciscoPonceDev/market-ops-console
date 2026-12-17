"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useAssistant } from "@/components/shell/assistant-bridge";
import { Button } from "@/components/ui/button";
import type { Dataset } from "@/lib/schemas/dataset";
import { isDemoSuggestion, SUGGESTIONS } from "@/lib/chat/suggestions";
import { useChatStream } from "@/lib/chat/use-chat-stream";
import { toViewContext } from "@/lib/chat/view-context";
import { readViewParams } from "@/lib/use-view-params";
import { announcement } from "./announcement";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { useFollowBottom } from "./use-follow-bottom";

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
    ask(question, toViewContext(dataset, readViewParams()));
  };
  // A question asked from elsewhere on the page brings the conversation along.
  const askFromOutside = useEffectEvent((question: string) => {
    // Rendered now, so the new question can be scrolled to.
    flushSync(() => askAndFollow(question));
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
