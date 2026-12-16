"use client";

import { Button } from "@/components/ui/button";
import { Composer } from "./composer";
import { Turn } from "./turn";
import { SUGGESTIONS } from "@/lib/chat/suggestions";
import { useChatStream } from "@/lib/chat/use-chat-stream";

export function Chat() {
  const { turns, status, ask, stop, retry } = useChatStream();
  const busy = status === "connecting" || status === "streaming";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div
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
                    onClick={() => ask(suggestion)}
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
              onRetry={index === turns.length - 1 ? retry : undefined}
            />
          ))
        )}
      </div>
      <Composer busy={busy} onAsk={ask} onStop={stop} />
    </div>
  );
}
