const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Revenue in fixed millions, e.g. 1676586 -> "$1.68M". */
export function formatRevenue(amount: number): string {
  return `$${(amount / 1_000_000).toFixed(2)}M`;
}

/** Percent points with an explicit sign and a true minus; zero is unsigned. */
export function formatSignedPercent(points: number): string {
  const text = Math.abs(points).toFixed(1);
  if (Number(text) === 0) return "0.0%";
  return `${points > 0 ? "+" : "−"}${text}%`;
}

/** "2026-05" -> "May 2026". Calendar maths only, so no timezone can shift it. */
export function formatPeriod(period: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  const month = match?.[2] ? MONTHS[Number(match[2]) - 1] : undefined;
  return match && month ? `${month} ${match[1]}` : period;
}
