import { formatPeriod } from "@/lib/format";
import { RegionCard, type RegionCardMarket } from "./region-card";

export function MarketsOverview({
  regions,
  markets,
  period,
}: {
  regions: { id: string; name: string }[];
  markets: (RegionCardMarket & { regionId: string })[];
  period: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body text-muted">
        Revenue for {formatPeriod(period)}. Growth is year on year.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {regions.map((region) => (
          <RegionCard
            key={region.id}
            region={region}
            markets={markets.filter((market) => market.regionId === region.id)}
          />
        ))}
      </div>
    </div>
  );
}
