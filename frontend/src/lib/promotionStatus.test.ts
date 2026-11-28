import { describe, expect, it } from "vitest";

import { promotionStatus } from "./promotionStatus";

const TODAY = "2026-03-10";

describe("promotionStatus", () => {
  it.each([
    [{ is_active: false, starts_on: "2026-01-01", ends_on: null }, "inactive"],
    [{ is_active: true, starts_on: "2026-01-01", ends_on: "2026-03-09" }, "ended"],
    [{ is_active: true, starts_on: "2026-03-11", ends_on: null }, "scheduled"],
    [{ is_active: true, starts_on: "2026-03-10", ends_on: "2026-03-10" }, "active"],
  ] as const)("%j is %s", (promotion, expected) => {
    expect(promotionStatus(promotion, TODAY)).toBe(expected);
  });
});
