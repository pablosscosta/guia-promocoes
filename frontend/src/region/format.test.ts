import { describe, expect, it } from "vitest";

import {
  createFormatters,
  createMoneyInput,
  normalizeDecimal,
  todayIn,
  weekdayNames,
} from "./format";

describe("createFormatters", () => {
  const brazil = createFormatters({ locale: "pt-BR", currency: "BRL" });

  it("formats prices with the region's currency and separators", () => {
    expect(brazil.price("1234.5")).toMatch(/^R\$\s1\.234,50$/);
  });

  it("adapts to another region without code changes", () => {
    const us = createFormatters({ locale: "en-US", currency: "USD" });

    expect(us.price("1234.5")).toBe("$1,234.50");
    expect(us.weekdays([0, 4])).toBe("Mon & Fri");
  });

  it("formats calendar dates without shifting them by time zone", () => {
    expect(brazil.date("2026-01-01")).toBe("01/01/2026");
  });

  it("names the weekday together with the date", () => {
    expect(brazil.dayAndDate("2027-01-24")).toBe("dom., 24/01/2027");
  });

  it("lists weekdays in order, joined the way the locale does", () => {
    expect(brazil.weekdays([4, 3])).toMatch(/^qui\.? e sex\.?$/);
  });

  it.each([
    [[0, 1, 2, 3, 4], "seg. a sex."],
    [[4, 0, 1, 2, 5], "seg. a qua., sex. e sáb."],
    [[4, 5, 6], "sex. a dom."],
    [[0, 6], "seg. e dom."],
    [[1, 2], "ter. e qua."],
  ])("turns three or more days in a row into a range: %j", (days, expected) => {
    expect(brazil.weekdays(days)).toBe(expected);
  });

  it("formats percentages the way the region does", () => {
    expect(brazil.percent(21)).toBe("21%");
    expect(brazil.percent(-21)).toBe("-21%");
  });
});

describe("weekdayNames", () => {
  it("starts on Monday, matching the API's numbering", () => {
    expect(weekdayNames("pt-BR")[0]).toBe("segunda-feira");
    expect(weekdayNames("pt-BR")[6]).toBe("domingo");
  });
});

describe("todayIn", () => {
  it("uses the region's time zone, not the browser's", () => {
    const lateNightInBrazil = new Date("2026-03-11T02:30:00Z");

    expect(todayIn("America/Santarem", lateNightInBrazil)).toBe("2026-03-10");
    expect(todayIn("UTC", lateNightInBrazil)).toBe("2026-03-11");
  });
});

describe("normalizeDecimal", () => {
  it.each([
    ["19,90", "19.90"],
    [" 19.90 ", "19.90"],
    ["", null],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeDecimal(input)).toBe(expected);
  });
});

describe("createMoneyInput", () => {
  const brl = createMoneyInput("pt-BR", "BRL");

  it("fills the amount from the right, like banking apps", () => {
    expect(brl.display(brl.digits("1"))).toMatch(/^R\$\s0,01$/);
    expect(brl.display(brl.digits("1590"))).toMatch(/^R\$\s15,90$/);
    expect(brl.toApi(brl.digits("1590"))).toBe("15.90");
  });

  it("ignores anything that is not a digit, including the mask itself", () => {
    expect(brl.digits("R$ 15,904")).toBe("15904");
    expect(brl.digits("abc")).toBe("");
  });

  it("round-trips values coming from the API", () => {
    expect(brl.fromApi("24.00")).toBe("2400");
    expect(brl.fromApi(null)).toBe("");
    expect(brl.toApi("")).toBe("");
  });

  it("follows the currency's own number of decimals", () => {
    const yen = createMoneyInput("ja-JP", "JPY");

    expect(yen.toApi(yen.digits("1500"))).toBe("1500");
    expect(yen.display("1500")).toMatch(/1,500/);
  });
});
