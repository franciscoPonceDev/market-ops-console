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
    // Columns follow the space left beside the assistant, not the window width.
    <div className="@container flex flex-col gap-4">
      <p className="text-body text-muted">
        Revenue for {formatPeriod(period)}. Growth is year on year.
      </p>
      <div className="grid gap-4 @min-[52rem]:grid-cols-2">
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
