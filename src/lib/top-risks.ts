import type { Dataset, Market } from "@/lib/schemas/dataset";
import { roundPoints } from "@/lib/format";
import { marketsFor, totals, type Node } from "@/lib/selectors";
import { statusApplies, type Status } from "@/lib/status";

export type Risk = {
  market: Market;
  status?: Status;
  attainmentPct: number | null;
  yoyPct: number | null;
  notes: { period: string; note: string }[];
};

export type TopRisks = {
  /** "status" reads `kpis.status`; "figures" is used where a status doesn't apply. */
  basis: "status" | "figures";
  risks: Risk[];
  /** How many markets qualify; by figures, only the first few are listed. */
  count: number;
};

const FIGURES_COUNT = 3;
const SEVERITY: Record<Status, number> = {
  off_track: 0,
  at_risk: 1,
  on_track: 2,
};

/** Judged on the figures as shown, so "100.0% of forecast" is never behind. */
const fallsShort = ({ attainmentPct, yoyPct }: Risk) =>
  roundPoints(attainmentPct ?? 100) < 100 || roundPoints(yoyPct ?? 0) < 0;

const byAttainment = (a: Risk, b: Risk) =>
  (a.attainmentPct ?? Infinity) - (b.attainmentPct ?? Infinity);

export function topRisks(
  dataset: Dataset,
  node: Node,
  period: string,
): TopRisks {
  const { productId } = node;
  const useStatus = statusApplies(dataset, { period, productId });
  const all: Risk[] = marketsFor(dataset, node).map((market) => {
    const at = totals(dataset, { marketId: market.id, productId }, period);
    return {
      market,
      status: useStatus ? market.kpis.status : undefined,
      attainmentPct: at?.attainmentPct ?? null,
      yoyPct: at?.yoyPct ?? null,
      notes: useStatus
        ? market.kpis.anomalies.map(({ period, note }) => ({ period, note }))
        : [],
    };
  });
  if (useStatus) {
    const risks = all
      .filter((r) => r.status !== "on_track")
      .sort(
        (a, b) =>
          SEVERITY[a.status ?? "on_track"] - SEVERITY[b.status ?? "on_track"] ||
          byAttainment(a, b),
      );
    return { basis: "status", risks, count: risks.length };
  }
  const short = all.filter(fallsShort).sort(byAttainment);
  return {
    basis: "figures",
    risks: short.slice(0, FIGURES_COUNT),
    count: short.length,
  };
}
