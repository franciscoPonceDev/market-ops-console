import { useSearchParams } from "next/navigation";
import { useId } from "react";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import {
  resolveCitation,
  type ResolvedCitation,
  type UnresolvedCitation,
} from "@/lib/chat/resolve-citation";
import { formatPeriod, formatRevenue, formatChange } from "@/lib/format";
import type { Citation } from "@/lib/schemas/chat";
import type { Dataset } from "@/lib/schemas/dataset";
import { selectionHref } from "@/lib/selection";

function Source({ source }: { source: ResolvedCitation }) {
  const { name, period, values, status, selection } = source;
  // Sources only appear after an answer, never in the prerender, so this needs no Suspense boundary. It is null outside the App Router.
  const search = useSearchParams()?.toString();
  return (
    <InPlaceLink
      // Carries the mode, so a new tab or a copied link opens the same view. A click still reads the URL at that moment.
      href={selectionHref(selection, search)}
      hrefAt={() => selectionHref(selection, window.location.search)}
      className="flex flex-col gap-1 break-words rounded-control border border-line p-3 text-small text-ink transition-colors hover:border-control hover:bg-hover"
    >
      {/* Looks like a link, though the whole card is the one link. */}
      <span className="font-medium text-accent underline">
        {name} · {formatPeriod(period)}
      </span>
      <span className="text-muted">
        {formatRevenue(values.actual)} actual vs{" "}
        {formatRevenue(values.forecast)} forecast
      </span>
      <span className="text-muted">
        MoM {formatChange(values.momPct)} · YoY {formatChange(values.yoyPct)}
      </span>
      {status ? (
        <span>
          <StatusPill status={status} />
        </span>
      ) : null}
    </InPlaceLink>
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
