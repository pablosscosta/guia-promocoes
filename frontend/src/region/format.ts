import type { RegionSettings } from "../api/types";
import { messages } from "../i18n/messages";

/** A known Monday, used to ask Intl for localized weekday names. */
const MONDAY = Date.UTC(2024, 0, 1);
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface Formatters {
  price: (value: string) => string;
  date: (isoDate: string) => string;
  /** "dom., 24/01/2027": the date with its weekday. */
  dayAndDate: (isoDate: string) => string;
  /** "seg. a qua., sex. e sáb.": three or more days in a row become a range. */
  weekdays: (days: number[]) => string;
  /** "21%": a whole percentage in the region's format. */
  percent: (value: number) => string;
}

/**
 * Locale-aware formatting driven by the region settings, so no currency symbol,
 * date order or weekday name is hard-coded.
 */
export function createFormatters(region: Pick<RegionSettings, "locale" | "currency">): Formatters {
  const currency = new Intl.NumberFormat(region.locale, {
    style: "currency",
    currency: region.currency,
  });
  // Promotion dates are calendar days, not instants: format them in UTC so they never shift.
  const date = new Intl.DateTimeFormat(region.locale, { dateStyle: "short", timeZone: "UTC" });
  const dayAndDate = new Intl.DateTimeFormat(region.locale, {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
  const list = new Intl.ListFormat(region.locale, { style: "short", type: "conjunction" });
  const shortNames = weekdayNames(region.locale, "short");
  const percent = new Intl.NumberFormat(region.locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const dayName = (day: number) => shortNames[day] ?? "";

  return {
    price: (value) => currency.format(Number(value)),
    date: (isoDate) => date.format(calendarDay(isoDate)),
    dayAndDate: (isoDate) => dayAndDate.format(calendarDay(isoDate)),
    weekdays: (days) =>
      list.format(
        consecutiveRuns(days)
          .map((run) =>
            run.length >= 3
              ? messages.promotions.dayRange(dayName(run[0] ?? 0), dayName(run.at(-1) ?? 0))
              : run.map(dayName),
          )
          .flat(),
      ),
    percent: (value) => percent.format(value / 100),
  };
}

/**
 * Groups weekdays into runs of consecutive days: [0, 1, 2, 4] becomes [[0, 1, 2], [4]].
 * The week starts on Monday, as in the API, so Sunday and Monday are not consecutive.
 */
export function consecutiveRuns(days: number[]): number[][] {
  const runs: number[][] = [];
  for (const day of [...new Set(days)].sort((a, b) => a - b)) {
    const current = runs.at(-1);
    if (current !== undefined && current.at(-1) === day - 1) {
      current.push(day);
    } else {
      runs.push([day]);
    }
  }
  return runs;
}

/** An ISO date (YYYY-MM-DD) as a UTC midnight Date, so formatting never shifts the day. */
export function calendarDay(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

export function weekdayNames(locale: string, style: "short" | "long" = "long"): string[] {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, index) => weekday.format(new Date(MONDAY + index * DAY_MS)));
}

/** Today's calendar date (YYYY-MM-DD) in the region's time zone, not the browser's. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

export interface MoneyInput {
  /** Value from the API ("15.90") to minor units as typed digits ("1590"); "" when empty. */
  fromApi: (value: string | null | undefined) => string;
  /** Keeps only the digits the user typed, so "R$ 1,590" becomes "1590". */
  digits: (typed: string) => string;
  /** "1590" -> "R$ 15,90", in the region's currency and separators. */
  display: (minor: string) => string;
  /** "1590" -> "15.90", the format the API expects. */
  toApi: (minor: string) => string;
}

const MAX_DIGITS = 12;

/**
 * Currency mask in the style of banking apps: digits fill the amount from the right.
 * The number of decimal places comes from Intl, so a currency without cents works too.
 */
export function createMoneyInput(locale: string, currency: string): MoneyInput {
  const formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
  const decimals = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  const scale = 10 ** decimals;

  return {
    fromApi: (value) =>
      value === null || value === undefined || value === ""
        ? ""
        : String(Math.round(Number(value) * scale)),
    digits: (typed) => typed.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_DIGITS),
    display: (minor) => (minor === "" ? "" : formatter.format(Number(minor) / scale)),
    toApi: (minor) => (minor === "" ? "" : (Number(minor) / scale).toFixed(decimals)),
  };
}

/** Accepts "19,90" or "19.90" and returns the API format, or null when empty. */
export function normalizeDecimal(value: string): string | null {
  const trimmed = value.trim().replace(",", ".");
  return trimmed === "" ? null : trimmed;
}
