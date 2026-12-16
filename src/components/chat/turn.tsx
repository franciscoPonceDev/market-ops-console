import { memo } from "react";
import { Badge } from "@/components/ui/badge";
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

export const Turn = memo(function Turn({ turn }: { turn: TurnData }) {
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
        </AiSurface>
      ) : turn.status === "aborted" ? (
        <p className="text-body text-muted">
          Stopped before an answer arrived.
        </p>
      ) : null}
    </article>
  );
});
