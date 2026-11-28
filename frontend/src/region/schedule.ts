import { calendarDay, DAY_MS } from "./format";

interface Schedule {
  starts_on: string;
  ends_on: string | null;
  weekdays: number[];
}

export interface UsableRange {
  /** First date on or after starts_on that falls on a selected weekday. */
  firstDay: string;
  /** Last date on or before ends_on that falls on a selected weekday; null when open-ended. */
  lastDay: string | null;
}

/**
 * The days a customer can actually use the promotion. A promotion "until 27/01" that only
 * runs on weekends really ends on Sunday, 24/01: that is the date worth showing.
 */
export function usableRange(schedule: Schedule): UsableRange {
  const days = new Set(schedule.weekdays);
  const firstDay = nearestSelectedDay(schedule.starts_on, days, 1);
  const lastDay = schedule.ends_on === null ? null : nearestSelectedDay(schedule.ends_on, days, -1);
  return { firstDay, lastDay };
}

/** Walks up to a week from `isoDate` in `direction` until a selected weekday is found. */
function nearestSelectedDay(isoDate: string, days: Set<number>, direction: 1 | -1): string {
  const start = calendarDay(isoDate).getTime();
  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = new Date(start + direction * offset * DAY_MS);
    if (days.has(mondayFirstWeekday(candidate))) {
      return candidate.toISOString().slice(0, 10);
    }
  }
  return isoDate;
}

/** JavaScript counts from Sunday (0); the API counts from Monday (0). */
function mondayFirstWeekday(date: Date): number {
  return (date.getUTCDay() + 6) % 7;
}
