import { describe, expect, it } from "vitest";

import { usableRange } from "./schedule";

const WEEKEND = [4, 5, 6]; // Friday, Saturday, Sunday

describe("usableRange", () => {
  it("moves an end date that falls midweek back to the last usable day", () => {
    // 27/01/2027 is a Wednesday; the last weekend day before it is Sunday, 24/01.
    const range = usableRange({
      starts_on: "2026-11-28",
      ends_on: "2027-01-27",
      weekdays: WEEKEND,
    });

    expect(range.lastDay).toBe("2027-01-24");
  });

  it("moves a start date forward to the first usable day", () => {
    // 03/12/2026 is a Thursday; a Sunday-only promotion really starts on 06/12.
    const range = usableRange({ starts_on: "2026-12-03", ends_on: null, weekdays: [6] });

    expect(range).toEqual({ firstDay: "2026-12-06", lastDay: null });
  });

  it("keeps dates that already fall on a selected day", () => {
    const range = usableRange({
      starts_on: "2026-11-27",
      ends_on: "2026-11-29",
      weekdays: WEEKEND,
    });

    expect(range).toEqual({ firstDay: "2026-11-27", lastDay: "2026-11-29" });
  });
});
