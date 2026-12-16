import { InPlaceLink } from "@/components/ui/in-place-link";
import { TEXT_LINK } from "@/components/ui/text-link";
import { formatChange } from "@/lib/format";
import type { Dataset, Market } from "@/lib/schemas/dataset";
import type { Mode } from "@/lib/search-params";
import { topMovers, totals, type Node } from "@/lib/selectors";

type Mover = { market: Market; value: number };

const HEAD = "px-2 py-1 text-small font-medium text-muted first:pl-3 last:pr-3";
const CELL = "h-8 px-2 first:pl-3 last:pr-3";

const COUNT: Record<Mode, number> = { executive: 3, analyst: 5 };

export function TopMovers({
  dataset,
  node,
  period,
  mode,
  hrefFor,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  mode: Mode;
  hrefFor: (node: Node) => string;
}) {
  // One market has nothing to rank against.
  if (node.marketId) return null;
  if (period === dataset.meta.periods[0])
    return <p className="text-body text-muted">No earlier month to compare</p>;

  const { gainers, losers } = topMovers(dataset, {
    node,
    period,
    metric: "mom",
    count: COUNT[mode],
  });
  const marketHref = (market: Market) =>
    hrefFor({ marketId: market.id, productId: node.productId });
  const yoyOf = (market: Market) =>
    totals(dataset, { marketId: market.id, productId: node.productId }, period)
      ?.yoyPct ?? null;

  const sides: [string, Mover[]][] = [
    ["Biggest risers", gainers],
    ["Biggest fallers", losers],
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-muted">Changes are month on month.</p>
      <div className="grid gap-4 @min-[40rem]:grid-cols-2">
        {sides.map(([title, movers]) => (
          <section key={title} className="flex min-w-0 flex-col gap-2">
            <h3 className="text-lead font-semibold text-ink">{title}</h3>
            {movers.length === 0 ? (
              <p className="text-body text-muted">None this month</p>
            ) : mode === "analyst" ? (
              <table
                aria-label={title}
                className="w-full rounded-card border border-line text-body"
              >
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className={`${HEAD} text-left`}>
                      Market
                    </th>
                    <th scope="col" className={`${HEAD} text-right`}>
                      MoM
                    </th>
                    <th scope="col" className={`${HEAD} text-right`}>
                      YoY
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {movers.map(({ market, value }) => (
                    <tr
                      key={market.id}
                      className="border-b border-line last:border-b-0"
                    >
                      <th
                        scope="row"
                        className={`${CELL} text-left font-normal text-ink`}
                      >
                        <InPlaceLink
                          href={marketHref(market)}
                          className={TEXT_LINK}
                        >
                          {market.name}
                        </InPlaceLink>
                      </th>
                      <td className={`${CELL} text-right text-ink`}>
                        {formatChange(value)}
                      </td>
                      <td className={`${CELL} text-right text-ink`}>
                        {formatChange(yoyOf(market))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <ul aria-label={title} className="flex flex-col">
                {movers.map(({ market, value }) => (
                  <li
                    key={market.id}
                    className="flex items-center justify-between gap-3 border-b border-line py-1 last:border-b-0"
                  >
                    <InPlaceLink
                      href={marketHref(market)}
                      className={TEXT_LINK}
                    >
                      {market.name}
                    </InPlaceLink>
                    <span className="text-body text-ink">
                      {formatChange(value)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
