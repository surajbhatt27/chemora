import { describe, expect, it } from "vitest";
import { INDICATORS, changesWithin } from "./indicators";

const indicator = (id: string) => {
  const found = INDICATORS.find((entry) => entry.id === id);
  expect(found).toBeDefined();
  return found!;
};

describe("indicator table", () => {
  it("gives each indicator a range that rises", () => {
    INDICATORS.forEach((entry) => {
      expect(entry.high).toBeGreaterThan(entry.low);
    });
  });

  it("keeps the ranges in pH order", () => {
    for (let index = 1; index < INDICATORS.length; index += 1) {
      expect(INDICATORS[index].low).toBeGreaterThan(INDICATORS[index - 1].low);
    }
  });
});

describe("changesWithin", () => {
  const jump = { low: 2.3, high: 6.3 };

  it("accepts a range that sits inside the jump", () => {
    expect(changesWithin(indicator("methyl-orange"), jump)).toBe(true);
  });

  it("rejects a range on the far side of it", () => {
    expect(changesWithin(indicator("phenolphthalein"), jump)).toBe(false);
  });

  it("rejects a range that only pokes into the jump", () => {
    // Methyl red starts right at the top of a jump that ends at 6.2.
    expect(changesWithin(indicator("methyl-red"), jump)).toBe(false);
    expect(
      changesWithin(indicator("methyl-red"), { low: 2.3, high: 6.2 })
    ).toBe(true);
  });

  it("treats a range that exactly fills the jump as a fit", () => {
    const bromothymol = indicator("bromothymol-blue");
    expect(changesWithin(bromothymol, { low: 6.0, high: 7.6 })).toBe(true);
  });
});
