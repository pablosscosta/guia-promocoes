import type { PromotionFilters } from "../api/endpoints";
import { calendarDay, DAY_MS, todayIn } from "../region/format";

/**
 * "When can I use it?": one choice at a time, so contradictory combinations such as
 * "Thursday" together with a date that falls on a Saturday cannot be expressed.
 */
export type When =
  | { kind: "any" }
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "weekday"; day: number }
  | { kind: "date"; date: string };

export const ANY: When = { kind: "any" };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** URL keys: ?quando=hoje|amanha, ?dia=0..6 or ?data=YYYY-MM-DD. */
export function whenFromSearch(search: URLSearchParams): When {
  const date = search.get("data");
  if (date !== null && ISO_DATE.test(date)) return { kind: "date", date };
  const day = Number(search.get("dia") ?? "x");
  if (Number.isInteger(day) && day >= 0 && day <= 6) return { kind: "weekday", day };
  const quando = search.get("quando");
  if (quando === "hoje") return { kind: "today" };
  if (quando === "amanha") return { kind: "tomorrow" };
  return ANY;
}

export function writeWhen(search: URLSearchParams, when: When): void {
  switch (when.kind) {
    case "today":
      search.set("quando", "hoje");
      break;
    case "tomorrow":
      search.set("quando", "amanha");
      break;
    case "weekday":
      search.set("dia", String(when.day));
      break;
    case "date":
      search.set("data", when.date);
      break;
    case "any":
      break;
  }
}

/** Value of the "Quando" select: "", "hoje", "amanha", "dia-0".."dia-6" or "data". */
export function selectValue(when: When): string {
  switch (when.kind) {
    case "today":
      return "hoje";
    case "tomorrow":
      return "amanha";
    case "weekday":
      return `dia-${when.day}`;
    case "date":
      return "data";
    case "any":
      return "";
  }
}

export function whenFromForm(choice: string, date: string): When {
  if (choice === "hoje") return { kind: "today" };
  if (choice === "amanha") return { kind: "tomorrow" };
  if (choice.startsWith("dia-")) return { kind: "weekday", day: Number(choice.slice(4)) };
  if (choice === "data" && ISO_DATE.test(date)) return { kind: "date", date };
  return ANY;
}

/** API filters for the choice; "tomorrow" is computed in the region's time zone. */
export function whenFilters(
  when: When,
  timeZone: string,
): Pick<PromotionFilters, "available_today" | "on" | "weekday"> {
  switch (when.kind) {
    case "today":
      return { available_today: true };
    case "tomorrow":
      return { on: addDays(todayIn(timeZone), 1) };
    case "weekday":
      return { weekday: when.day };
    case "date":
      return { on: when.date };
    case "any":
      return {};
  }
}

export function addDays(isoDate: string, days: number): string {
  return new Date(calendarDay(isoDate).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}
