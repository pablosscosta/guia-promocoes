import { describe, expect, it } from "vitest";

import { discountPercent } from "./discount";

describe("discountPercent", () => {
  it.each([
    ["19.00", "15.00", 21],
    ["24.00", "12.00", 50],
    ["10.00", "9.96", null],
    ["10.00", "10.00", null],
    ["10.00", "12.00", null],
    ["0.00", "0.00", null],
    [null, "12.00", null],
    ["24.00", null, null],
  ])("from %j to %j is %j", (regular, promo, expected) => {
    expect(discountPercent(regular, promo)).toBe(expected);
  });
});
