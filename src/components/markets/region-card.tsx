import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { TEXT_LINK } from "@/components/ui/text-link";
import { formatChange, formatRevenue } from "@/lib/format";
import type { Region } from "@/lib/schemas/dataset";
import type { Status } from "@/lib/status";

export type RegionCardMarket = {
  id: string;
  name: string;
  href: string;
  /** Null where the dataset has no figure for the selection. */
  revenue: number | null;
  growthPct: number | null;
  status: Status;
};

const HEAD =
  "px-1 py-1 text-small font-medium text-muted first:pl-3 last:pr-3 sm:px-2";
const CELL = "h-8 px-1 first:pl-3 last:pr-3 sm:px-2";

export function RegionCard({
  region,
  href,
  markets,
  showStatus,
}: {
  region: Region;
  /** Where the heading links; leave out when the region is already the view. */
  href?: string;
  markets: RegionCardMarket[];
  showStatus: boolean;
}) {
  const titleId = `region-${region.id}`;
  return (
    <Card
      title={
        href === undefined ? (
          region.name
        ) : (
          <InPlaceLink href={href} className={TEXT_LINK}>
            {region.name}
          </InPlaceLink>
        )
      }
      titleId={titleId}
      level={3}
    >
      <table
        aria-labelledby={titleId}
        className="mt-1 w-full text-body sm:table-fixed"
      >
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${HEAD} text-left sm:w-[32%]`}>
              Market
            </th>
            {showStatus ? (
              <th scope="col" className={`${HEAD} text-left sm:w-[30%]`}>
                Status
              </th>
            ) : null}
            <th scope="col" className={`${HEAD} text-right`}>
              Revenue
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Growth
            </th>
          </tr>
        </thead>
        <tbody>
          {markets.map((market) => (
            <tr
              key={market.id}
              className="border-b border-line last:border-b-0"
            >
              <th
                scope="row"
                className={`${CELL} text-left font-normal text-ink`}
              >
                <InPlaceLink href={market.href} className={TEXT_LINK}>
                  {market.name}
                </InPlaceLink>
              </th>
              {showStatus ? (
                <td className={`${CELL} whitespace-nowrap`}>
                  <StatusPill status={market.status} />
                </td>
              ) : null}
              <td className={`${CELL} text-right text-ink`}>
                {market.revenue === null ? "–" : formatRevenue(market.revenue)}
              </td>
              <td className={`${CELL} text-right text-ink`}>
                {formatChange(market.growthPct)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
