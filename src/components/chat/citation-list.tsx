import { useId, type MouseEvent } from "react";
import { StatusPill } from "@/components/ui/status-pill";
import {
  resolveCitation,
  type ResolvedCitation,
  type UnresolvedCitation,
} from "@/lib/chat/resolve-citation";
import { formatPeriod, formatRevenue, formatSignedPercent } from "@/lib/format";
import type { Citation } from "@/lib/schemas/chat";
import type { Dataset } from "@/lib/schemas/dataset";
import { selectionHref, type Selection } from "@/lib/selection";

const change = (points: number | null) =>
  points === null ? "–" : formatSignedPercent(points);

/** Updates the URL in place; the dashboard follows it. Modified clicks stay the browser's. */
function select(event: MouseEvent<HTMLAnchorElement>, selection: Selection) {
  if (
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  const next = selectionHref(selection, window.location.search);
  if (next === window.location.search) return;
  window.history.pushState(null, "", next);
}

function Source({ source }: { source: ResolvedCitation }) {
  const { name, period, values, status, selection } = source;
  return (
    <a
      href={selectionHref(selection)}
      onClick={(event) => select(event, selection)}
      className="flex flex-col gap-1 break-words rounded-control border border-line p-3 text-small text-ink hover:bg-sunken"
    >
      <span className="font-medium">
        {name} · {formatPeriod(period)}
      </span>
      <span className="text-muted">
        {formatRevenue(values.actual)} actual vs{" "}
        {formatRevenue(values.forecast)} forecast
      </span>
      <span className="text-muted">
        MoM {change(values.momPct)} · YoY {change(values.yoyPct)}
      </span>
      {status ? (
        <span>
          <StatusPill status={status} />
        </span>
      ) : null}
    </a>
  );
}

function Unmatched({ source }: { source: UnresolvedCitation }) {
  return (
    <div className="flex flex-col gap-1 rounded-control border border-dashed border-line p-3 text-small">
      <span className="font-medium text-ink">
        {"Couldn't match to the dataset"}
      </span>
      {source.label ? <span className="text-ink">{source.label}</span> : null}
      <span className="text-muted">{source.reason}</span>
    </div>
  );
}

export function CitationList({
  dataset,
  citations,
}: {
  dataset: Dataset;
  citations: Citation[];
}) {
  const headingId = useId();
  return (
    <div className="flex flex-col gap-2">
      <p id={headingId} className="text-small font-medium text-muted">
        From the dataset
      </p>
      <ul aria-labelledby={headingId} className="flex flex-col gap-2">
        {citations.map((citation, index) => {
          const source = resolveCitation(dataset, citation);
          return (
            <li key={index} className="min-w-0">
              {source.resolved ? (
                <Source source={source} />
              ) : (
                <Unmatched source={source} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
