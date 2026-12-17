import { breaches } from "@/lib/alerts";
import {
  formatPercent,
  formatPeriod,
  formatRevenue,
  roundPoints,
} from "@/lib/format";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import { changePct, marketsFor, totals, type Node } from "@/lib/selectors";

const MAX_NAMED = 3;
/** Percent the view's revenue must move, as rounded on screen. */
const MIN_REVENUE_MOVE = 1;

/** "Brazil", "Brazil and Japan", "Brazil, Japan, Peru and 2 more". */
function nameList(names: string[]): string {
  if (names.length <= MAX_NAMED)
    return names.length > 1
      ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
      : (names[0] ?? "");
  return `${names.slice(0, MAX_NAMED).join(", ")} and ${names.length - MAX_NAMED} more`;
}

const sentence = (names: string[], one: string, many: string) =>
  names.length ? `${nameList(names)} ${names.length > 1 ? many : one}.` : null;

/** The attainment as rounded on screen, or null where there is none. */
function shownAttainment(dataset: Dataset, marketId: string, node: Node) {
  const raw = totals(
    dataset,
    { marketId, productId: node.productId },
    dataset.meta.latestPeriod,
  )?.attainmentPct;
  return raw == null ? null : roundPoints(raw);
}

/** What changed between two datasets, for the markets in view, in a sentence a screen reader can speak. Null when nothing meaningful changed. */
export function summariseLive(
  before: Dataset,
  after: Dataset,
  node: Node,
  rules: AlertRule[],
): string | null {
  const inView = marketsFor(after, node);
  const crossed = { above: [] as string[], below: [] as string[] };
  for (const { id, name } of inView) {
    const was = shownAttainment(before, id, node);
    const now = shownAttainment(after, id, node);
    // Exactly 100.0 is neither side, so it is silent and the next move off it is judged against it.
    if (was === null || now === null || now === 100) continue;
    if (Math.sign(now - 100) !== Math.sign(was - 100))
      crossed[now > 100 ? "above" : "below"].push(name);
  }
  const view = { period: after.meta.latestPeriod, productId: node.productId };
  const wasBreaching = breaches(before, rules, view);
  const nowBreaching = breaches(after, rules, view);
  const named = (started: boolean) =>
    inView
      .filter(
        ({ id }) =>
          nowBreaching.has(id) === started && wasBreaching.has(id) !== started,
      )
      .map(({ name }) => name);
  const revenueNow = totals(after, node, view.period)?.actual;
  const change =
    revenueNow === undefined
      ? null
      : changePct(revenueNow, totals(before, node, view.period)?.actual);
  const revenue =
    revenueNow !== undefined &&
    change !== null &&
    Math.abs(roundPoints(change)) >= MIN_REVENUE_MOVE
      ? `Revenue is ${change > 0 ? "up" : "down"} ${formatPercent(Math.abs(change))} to ${formatRevenue(revenueNow)}.`
      : null;
  const parts = [
    sentence(crossed.above, "is now above forecast", "are now above forecast"),
    sentence(crossed.below, "is now below forecast", "are now below forecast"),
    sentence(
      named(true),
      "now breaches an alert rule",
      "now breach an alert rule",
    ),
    sentence(
      named(false),
      "no longer breaches an alert rule",
      "no longer breach an alert rule",
    ),
    revenue,
  ].filter((part) => part !== null);
  // The latest month is the only one that moves, so the text says which it is.
  return parts.length
    ? `${formatPeriod(view.period)}: ${parts.join(" ")}`
    : null;
}
