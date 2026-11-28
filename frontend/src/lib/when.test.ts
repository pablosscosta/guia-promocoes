import { describe, expect, it } from "vitest";

import { addDays, selectValue, whenFilters, whenFromForm, whenFromSearch, writeWhen } from "./when";

describe("when", () => {
  it.each([
    ["quando=hoje", { kind: "today" }],
    ["quando=amanha", { kind: "tomorrow" }],
    ["dia=5", { kind: "weekday", day: 5 }],
    ["data=2026-12-05", { kind: "date", date: "2026-12-05" }],
    ["dia=9", { kind: "any" }],
    ["data=05/12/2026", { kind: "any" }],
    ["", { kind: "any" }],
  ])("reads %j from the URL", (query, expected) => {
    expect(whenFromSearch(new URLSearchParams(query))).toEqual(expected);
  });

  it("round-trips through the URL and the select", () => {
    for (const when of [
      { kind: "today" },
      { kind: "tomorrow" },
      { kind: "weekday", day: 0 },
      { kind: "date", date: "2026-12-05" },
    ] as const) {
      const search = new URLSearchParams();
      writeWhen(search, when);
      expect(whenFromSearch(search)).toEqual(when);
      const date = when.kind === "date" ? when.date : "";
      expect(whenFromForm(selectValue(when), date)).toEqual(when);
    }
  });

  it("ignores a date choice without a date", () => {
    expect(whenFromForm("data", "")).toEqual({ kind: "any" });
  });

  it("maps each choice to the API filters", () => {
    expect(whenFilters({ kind: "today" }, "UTC")).toEqual({ available_today: true });
    expect(whenFilters({ kind: "weekday", day: 5 }, "UTC")).toEqual({ weekday: 5 });
    expect(whenFilters({ kind: "date", date: "2026-12-05" }, "UTC")).toEqual({ on: "2026-12-05" });
    expect(whenFilters({ kind: "any" }, "UTC")).toEqual({});
  });

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });
});
