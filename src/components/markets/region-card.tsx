import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRevenue, formatSignedPercent } from "@/lib/format";

export type RegionCardMarket = {
  id: string;
  name: string;
  kpis: { revenue: number; growthPct: number; status: string };
};

const HEAD = "px-2 py-1 text-small font-medium text-muted sm:px-3";
const CELL = "h-8 px-2 sm:px-3";

export function RegionCard({
  region,
  markets,
}: {
  region: { id: string; name: string };
  markets: RegionCardMarket[];
}) {
  const titleId = `region-${region.id}`;
  return (
    <Card title={region.name} titleId={titleId}>
      <table aria-labelledby={titleId} className="mt-1 w-full text-body">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${HEAD} text-left`}>
              Market
            </th>
            <th scope="col" className={`${HEAD} text-left`}>
              Status
            </th>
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
                {market.name}
              </th>
              <td className={`${CELL} whitespace-nowrap`}>
                <StatusPill status={market.kpis.status} />
              </td>
              <td className={`${CELL} text-right text-ink`}>
                {formatRevenue(market.kpis.revenue)}
              </td>
              <td className={`${CELL} text-right text-ink`}>
                {formatSignedPercent(market.kpis.growthPct)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
