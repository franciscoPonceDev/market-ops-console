import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { TEXT_LINK } from "@/components/ui/text-link";
import { formatChange, formatPercent, formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { topRisks } from "@/lib/top-risks";

/** The markets that need attention, computed from the data (not AI). */
export function TopRisks({
  dataset,
  node,
  period,
  hrefFor,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  hrefFor: (node: Node) => string;
}) {
  const { basis, risks, count } = topRisks(dataset, node, period);
  return (
    <Card title="Top risks" titleId="top-risks" level={3}>
      <div className="flex flex-col gap-1 px-(--card-inset) py-2">
        {basis === "figures" ? (
          <p className="text-small text-muted">
            Status doesn’t apply here, so these are markets behind forecast or
            down year on year.
            {count > risks.length
              ? ` The ${risks.length} lowest against forecast, of ${count}.`
              : null}
          </p>
        ) : null}
        {risks.length === 0 ? (
          <p className="text-body text-muted">
            {basis === "status"
              ? "No market is off track or at risk."
              : "No market is behind forecast or down year on year."}
          </p>
        ) : (
          <ul aria-labelledby="top-risks" className="@container flex flex-col">
            {risks.map((risk) => (
              <li
                key={risk.market.id}
                className="border-b border-line py-2 last:border-b-0"
              >
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-ink @min-[40rem]:grid @min-[40rem]:grid-cols-[12rem_7rem_1fr]">
                  <InPlaceLink
                    href={hrefFor({
                      marketId: risk.market.id,
                      productId: node.productId,
                    })}
                    className={TEXT_LINK}
                  >
                    {risk.market.name}
                  </InPlaceLink>
                  {risk.status ? (
                    <StatusPill
                      status={risk.status}
                      className="@min-[40rem]:justify-self-start"
                    />
                  ) : null}
                  <span className="@min-[40rem]:col-start-3">
                    {risk.attainmentPct === null
                      ? "–"
                      : formatPercent(risk.attainmentPct)}{" "}
                    of forecast, {formatChange(risk.yoyPct)} year on year
                  </span>
                </p>
                {risk.notes.map(({ period: month, note }) => (
                  <p key={`${month} ${note}`} className="text-small text-muted">
                    {formatPeriod(month)}. {note}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
