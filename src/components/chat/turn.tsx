import { memo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AiSurface } from "@/components/ui/ai-surface";
import type { Turn as TurnData } from "@/lib/chat/use-chat-stream";

const paragraphsOf = (text: string) =>
  text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim());

function Cursor() {
  return (
    <span
      aria-hidden="true"
      className="ml-0.5 inline-block h-4 w-0.5 bg-ai-text align-middle motion-safe:animate-pulse"
    />
  );
}

export const Turn = memo(function Turn({
  turn,
  onRetry,
}: {
  turn: TurnData;
  onRetry?: () => void;
}) {
  const paragraphs = paragraphsOf(turn.text);
  const streaming = turn.status === "streaming";
  return (
    <article className="flex flex-col gap-3">
      <h3 className="text-body font-semibold text-ink">{turn.question}</h3>
      {turn.status === "connecting" ? (
        <p className="text-body text-muted">Working on it…</p>
      ) : null}
      {paragraphs.length > 0 ? (
        <AiSurface>
          <div className="flex flex-col gap-3">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>
                {paragraph.trim()}
                {streaming && index === paragraphs.length - 1 ? (
                  <Cursor />
                ) : null}
              </p>
            ))}
          </div>
          {turn.status === "aborted" ? (
            <Badge className="mt-3">Stopped</Badge>
          ) : null}
          {turn.status === "error" ? (
            <Badge tone="at-risk" className="mt-3">
              Incomplete
            </Badge>
          ) : null}
        </AiSurface>
      ) : turn.status === "aborted" ? (
        <p className="text-body text-muted">
          Stopped before an answer arrived.
        </p>
      ) : null}
      {turn.status === "error" ? (
        <div className="flex flex-col items-start gap-2 rounded-card border border-off-track-mark bg-off-track-tint p-4">
          <h4 className="text-body font-semibold text-off-track-text">
            {"Couldn't get an answer"}
          </h4>
          <p className="text-body text-ink">{turn.message}</p>
          {onRetry ? <Button onClick={onRetry}>Retry</Button> : null}
        </div>
      ) : null}
    </article>
  );
});
