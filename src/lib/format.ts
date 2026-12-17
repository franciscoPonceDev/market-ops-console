import { PERIOD_PATTERN } from "./period";

// Building a formatter is slow and a chart formats over a hundred values per render, so each is built once.
const numberFormats = new Map<string, Intl.NumberFormat>();
const periodFormats = new Map<string, Intl.DateTimeFormat>();

/** Intl number text with a true minus and no negative zero. */
function formatNumber(
  value: number,
  locale: string,
  options: Intl.NumberFormatOptions,
): string {
  const key = `${locale} ${JSON.stringify(options)}`;
  let formatter = numberFormats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      signDisplay: "negative",
      ...options,
    });
    numberFormats.set(key, formatter);
  }
  return formatter.format(value).replace("-", "−");
}

const USD = { style: "currency", currency: "USD" } as const;

/** Millions as shown, to two places. */
const toMillions = (amount: number) => (amount / 1_000_000).toFixed(2);

/**
 * Headline revenue. en-US shows fixed millions, e.g. 1676586 -> "$1.68M";
 * other locales use their own compact units.
 */
export function formatRevenue(amount: number, locale = "en-US"): string {
  if (locale !== "en-US") {
    return formatNumber(amount, locale, {
      ...USD,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }
  const millions = toMillions(Math.abs(amount));
  const sign = amount < 0 && Number(millions) !== 0 ? "−" : "";
  return `${sign}$${millions}M`;
}

/** Whole dollars, e.g. "$1,235". */
export function formatCurrency(amount: number, locale = "en-US"): string {
  return formatNumber(amount, locale, { ...USD, maximumFractionDigits: 0 });
}

const inWholeDollars = (amounts: number[]) =>
  amounts.every((amount) => Math.abs(amount) < 1_000_000);

/** One format for a whole revenue series: whole dollars while it stays under $1M, where "$0.09M" would hide real differences. */
export function revenueFormatFor(
  amounts: number[],
): (amount: number) => string {
  return inWholeDollars(amounts)
    ? (amount) => formatCurrency(amount)
    : (amount) => formatRevenue(amount);
}

/** Rounds an amount to what `revenueFormatFor` shows for the same series, so equal text means equal numbers. */
export function revenueRoundingFor(
  amounts: number[],
): (amount: number) => number {
  return inWholeDollars(amounts)
    ? Math.round
    : (amount) => Math.round(Number(toMillions(amount)) * 1_000_000);
}

/** A short revenue label for a chart axis: "$26M", "$6.5M", "$750K", "$0". Up to two decimals, only where needed. */
export function formatAxisRevenue(amount: number, locale = "en-US"): string {
  const size = Math.abs(amount);
  const [divisor, unit] =
    size >= 1_000_000
      ? [1_000_000, "M"]
      : size >= 1_000
        ? [1_000, "K"]
        : [1, ""];
  const text = formatNumber(Math.abs(amount) / divisor, locale, {
    maximumFractionDigits: 2,
  });
  const sign = amount < 0 && text !== "0" ? "−" : "";
  return `${sign}$${text}${unit}`;
}

/** A plain number in compact units, e.g. "1.2M". */
export function formatCompact(value: number, locale = "en-US"): string {
  return formatNumber(value, locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
}

const PERCENT = {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;

/** Percent points to the one place shown, halves away from zero. The formatters and the colour steps share it, so text and colour agree. */
export function roundPoints(points: number): number {
  return (Math.sign(points) * Math.round(Math.abs(points) * 10)) / 10;
}

/** Percent points, e.g. 104.5 -> "104.5%". */
export function formatPercent(points: number, locale = "en-US"): string {
  return formatNumber(roundPoints(points) / 100, locale, PERCENT);
}

/** Percent points with an explicit sign; zero is unsigned. */
export function formatSignedPercent(points: number, locale = "en-US"): string {
  return formatNumber(roundPoints(points) / 100, locale, {
    ...PERCENT,
    signDisplay: "exceptZero",
  });
}

/** "2026-05" -> "May 2026". Built and read in UTC, so no timezone can shift it. */
export function formatPeriod(period: string, locale = "en-US"): string {
  const match = PERIOD_PATTERN.exec(period);
  if (!match) return period;
  let formatter = periodFormats.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    periodFormats.set(locale, formatter);
  }
  return formatter.format(Date.UTC(Number(match[1]), Number(match[2]) - 1));
}

/** A signed change, or a dash where it can't be computed. */
export function formatChange(points: number | null, locale = "en-US"): string {
  return points === null ? "–" : formatSignedPercent(points, locale);
}
