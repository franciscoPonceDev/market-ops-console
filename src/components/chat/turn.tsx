import { memo } from "react";
import { Info, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AiSurface } from "@/components/ui/ai-surface";
import { viewContextLabel } from "@/lib/chat/view-context";
import { formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Turn as TurnData } from "@/lib/chat/use-chat-stream";
import type { Citation } from "@/lib/schemas/chat";
import { CitationList } from "./citation-list";
import { Confidence } from "./confidence";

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

/** What sits under the answer text, inside the AI surface. */
function SurfaceFooter({ turn }: { turn: TurnData }) {
  switch (turn.status) {
    case "aborted":
      return <Badge className="mt-3">Stopped</Badge>;
    case "error":
      return (
        <Badge tone="at-risk" className="mt-3">
          Incomplete
        </Badge>
      );
    case "done":
      if (turn.kind === "abstain") return null;
      return (
        <>
          {turn.kind === "low_confidence" ? <DirectionalBanner /> : null}
          <Confidence level={turn.confidence} />
        </>
      );
    default:
      return null;
  }
}

function DirectionalBanner() {
  return (
    <p className="mt-3 flex items-center gap-2 rounded-control bg-at-risk-tint px-3 py-2 text-small font-medium text-at-risk-text">
      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
      Treat this as directional, not a firm answer.
    </p>
  );
}

function Answer({ turn }: { turn: TurnData }) {
  const paragraphs = paragraphsOf(turn.text);
  if (paragraphs.length === 0) return null;
  return (
    <AiSurface>
      <div className="flex flex-col gap-3">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>
            {paragraph.trim()}
            {turn.status === "streaming" && index === paragraphs.length - 1 ? (
              <Cursor />
            ) : null}
          </p>
        ))}
      </div>
      <SurfaceFooter turn={turn} />
    </AiSurface>
  );
}

function AbstainNotice({ dataset }: { dataset: Dataset }) {
  const { periods, latestPeriod } = dataset.meta;
  const first = formatPeriod(periods[0] ?? latestPeriod);
  return (
    <div className="flex flex-col gap-1 rounded-card border border-line bg-sunken p-4">
      <h4 className="flex items-center gap-2 text-body font-semibold text-ink">
        <Info aria-hidden="true" className="size-4 shrink-0" />
        {"Can't answer from this data"}
      </h4>
      <p className="text-body text-muted">
        The data covers {first} to {formatPeriod(latestPeriod)}.
      </p>
    </div>
  );
}

function Sources({
  citations,
  dataset,
}: {
  citations: Citation[];
  dataset: Dataset;
}) {
  if (citations.length === 0)
    return <p className="text-body text-muted">No sources cited.</p>;
  return <CitationList dataset={dataset} citations={citations} />;
}

function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-card border border-off-track-mark bg-off-track-tint p-4">
      <h4 className="text-body font-semibold text-off-track-text">
        {"Couldn't get an answer"}
      </h4>
      <p className="text-body text-ink">{message}</p>
      {onRetry ? <Button onClick={onRetry}>Retry</Button> : null}
    </div>
  );
}

/** What sits under the AI surface, outside it. */
function Aftermath({
  turn,
  dataset,
  onRetry,
}: {
  turn: TurnData;
  dataset: Dataset;
  onRetry?: () => void;
}) {
  switch (turn.status) {
    case "connecting":
      return <p className="text-body text-muted">Working on it…</p>;
    case "aborted":
      return turn.text.trim() ? null : (
        <p className="text-body text-muted">
          Stopped before an answer arrived.
        </p>
      );
    case "error":
      return <ErrorCard message={turn.message} onRetry={onRetry} />;
    case "done":
      return turn.kind === "abstain" ? (
        <AbstainNotice dataset={dataset} />
      ) : (
        <Sources citations={turn.citations} dataset={dataset} />
      );
    default:
      return null;
  }
}

export const Turn = memo(function Turn({
  turn,
  dataset,
  onRetry,
}: {
  turn: TurnData;
  dataset: Dataset;
  onRetry?: () => void;
}) {
  return (
    // The margin leaves room below for the answer when the page scrolls to a new question.
    <article className="flex flex-col gap-3 max-lg:scroll-mb-[50dvh]">
      {/* The question: a bubble on the right, with the view it was asked from under it. */}
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[85%] rounded-card bg-sunken px-3 py-2">
          <h3 className="text-body font-semibold [overflow-wrap:anywhere] text-ink">
            {turn.question}
          </h3>
        </div>
        {turn.context ? (
          <p className="max-w-[85%] text-right text-caption [overflow-wrap:anywhere] text-muted">
            {`Asked about: ${viewContextLabel(dataset, turn.context)}`}
          </p>
        ) : null}
      </div>
      <Answer turn={turn} />
      <Aftermath turn={turn} dataset={dataset} onRetry={onRetry} />
    </article>
  );
});
