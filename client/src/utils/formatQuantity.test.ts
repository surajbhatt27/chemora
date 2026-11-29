import { describe, expect, it } from "vitest";
import { formatQuantity } from "./formatQuantity";

describe("formatQuantity", () => {
  it("keeps the fixed decimals for ordinary amounts", () => {
    expect(formatQuantity(16)).toBe("16");
    expect(formatQuantity(35.9334)).toBe("35.9334");
    expect(formatQuantity(0.5)).toBe("0.5");
  });

  it("trims trailing zeros", () => {
    expect(formatQuantity(1.23)).toBe("1.23");
    expect(formatQuantity(2.1000001)).toBe("2.1");
  });

  it("uses significant figures instead of rounding a small value to zero", () => {
    expect(formatQuantity(1e-9)).toBe("1e-9");
    expect(formatQuantity(6.233e-11)).toBe("6.23e-11");
    expect(formatQuantity(1.563e-11)).toBe("1.56e-11");
    expect(formatQuantity(1e-6)).toBe("1e-6");
  });

  it("falls back to exponential when the plain digits bury a large value", () => {
    expect(formatQuantity(1e12)).toBe("1e+12");
    expect(formatQuantity(5.55e306)).toBe("5.55e+306");
    expect(formatQuantity(1e9)).toBe("1e+9");
    expect(formatQuantity(1.5e9)).toBe("1.5e+9");
    expect(formatQuantity(999999)).toBe("999999");
  });

  it("applies the same small-value rule to a custom decimal count", () => {
    expect(formatQuantity(0.004, 2)).toBe("4e-3");
    expect(formatQuantity(0.5, 2)).toBe("0.5");
  });

  it("prints zero as zero", () => {
    expect(formatQuantity(0)).toBe("0");
    expect(formatQuantity(-0)).toBe("0");
  });

  it("prints a dash for values that are not finite", () => {
    expect(formatQuantity(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatQuantity(Number.NEGATIVE_INFINITY)).toBe("—");
    expect(formatQuantity(Number.NaN)).toBe("—");
  });
});
