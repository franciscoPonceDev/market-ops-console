import { memo } from "react";
import type { Turn as TurnData } from "@/lib/chat/use-chat-stream";

export const Turn = memo(function Turn({ turn }: { turn: TurnData }) {
  return (
    <article className="flex flex-col gap-3">
      <h3 className="text-body font-semibold text-ink">{turn.question}</h3>
      {turn.status === "connecting" ? (
        <p className="text-body text-muted">Working on it…</p>
      ) : null}
    </article>
  );
});
