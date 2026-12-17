import { AlertFlag } from "@/components/alerts/alert-flag";
import type { Severity } from "@/lib/schemas/alerts";
import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { ROW_HOVER, TABLE_CELL, TABLE_HEAD } from "@/components/ui/table-cell";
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
  /** Set when the market breaches an alert rule. */
  alert?: Severity;
};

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
            <th scope="col" className={`${TABLE_HEAD} text-left sm:w-[38%]`}>
              Market
            </th>
            {showStatus ? (
              <th scope="col" className={`${TABLE_HEAD} text-left sm:w-[26%]`}>
                Status
              </th>
            ) : null}
            <th scope="col" className={`${TABLE_HEAD} text-right`}>
              Revenue
            </th>
            <th scope="col" className={`${TABLE_HEAD} text-right`}>
              Growth
            </th>
          </tr>
        </thead>
        <tbody>
          {markets.map((market) => (
            <tr
              key={market.id}
              className={`border-b border-line last:border-b-0 ${ROW_HOVER}`}
            >
              <th
                scope="row"
                className={`${TABLE_CELL} text-left font-normal text-ink`}
              >
                <InPlaceLink href={market.href} className={TEXT_LINK}>
                  {market.name}
                </InPlaceLink>
                {market.alert ? (
                  <AlertFlag severity={market.alert} className="ml-1" />
                ) : null}
              </th>
              {showStatus ? (
                <td className={`${TABLE_CELL} whitespace-nowrap`}>
                  <StatusPill status={market.status} />
                </td>
              ) : null}
              <td className={`${TABLE_CELL} text-right text-ink`}>
                {market.revenue === null ? "–" : formatRevenue(market.revenue)}
              </td>
              <td className={`${TABLE_CELL} text-right text-ink`}>
                {formatChange(market.growthPct)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
