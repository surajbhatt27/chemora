import { describe, expect, it } from "vitest";
import { getBufferState } from "./buffer";
import { WEAK_PRESETS } from "./acidBase";

/** Acetic acid: pKa 4.7447 at 25 °C. */
const ACETIC_KA = 1.8e-5;
const ACETIC_PKA = -Math.log10(ACETIC_KA);

describe("getBufferState", () => {
  it("returns pH = pKa when the acid and base are equimolar", () => {
    const state = getBufferState(ACETIC_KA, 0.1, 0.1);

    expect(state.pH).toBeCloseTo(ACETIC_PKA, 10);
    expect(state.ratio).toBeCloseTo(1, 12);
    expect(state.inRange).toBe(true);
  });

  it("computes pH from a hand-checkable ratio", () => {
    // 0.2 M HA with 0.1 M A⁻ is a 1:2 ratio: pH = 4.7447 − 0.3010.
    const state = getBufferState(ACETIC_KA, 0.2, 0.1);

    expect(state.ratio).toBeCloseTo(0.5, 12);
    expect(state.pH).toBeCloseTo(4.4437, 4);
  });

  it("shifts one pH unit per factor of ten", () => {
    expect(getBufferState(ACETIC_KA, 0.1, 0.01).pH).toBeCloseTo(
      ACETIC_PKA - 1,
      10
    );
    expect(getBufferState(ACETIC_KA, 0.01, 0.1).pH).toBeCloseTo(
      ACETIC_PKA + 1,
      10
    );
    expect(getBufferState(ACETIC_KA, 0.01, 1).pH).toBeCloseTo(
      ACETIC_PKA + 2,
      10
    );
  });

  it("depends on the ratio, not the absolute concentrations", () => {
    const dilute = getBufferState(ACETIC_KA, 0.001, 0.002);
    const concentrated = getBufferState(ACETIC_KA, 0.5, 1);

    expect(dilute.pH).toBeCloseTo(concentrated.pH, 12);
  });

  it("centres the effective range one pH unit either side of pKa", () => {
    const { range, pKa } = getBufferState(ACETIC_KA, 0.1, 0.1);

    expect(range.min).toBeCloseTo(pKa - 1, 12);
    expect(range.max).toBeCloseTo(pKa + 1, 12);
  });

  it("flags ratios beyond 1:10 as outside the buffer range", () => {
    // Exactly 1:10 is the edge of the useful window, so it still counts.
    expect(getBufferState(ACETIC_KA, 0.1, 0.01).inRange).toBe(true);
    expect(getBufferState(ACETIC_KA, 0.1, 0.009).inRange).toBe(false);
    expect(getBufferState(ACETIC_KA, 1, 100).inRange).toBe(false);
  });

  it("uses the acid's own pKa for other presets", () => {
    const formic = WEAK_PRESETS.find((preset) => preset.id === "formic-acid");

    if (!formic) throw new Error("formic acid preset is missing");

    const state = getBufferState(formic.constant, 0.02, 0.08);

    expect(state.pKa).toBeCloseTo(3.7447, 4);
    expect(state.pH).toBeCloseTo(-Math.log10(1.8e-4) + Math.log10(4), 10);
  });

  it("rejects non-positive or non-finite concentrations", () => {
    for (const bad of [0, -0.1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => getBufferState(ACETIC_KA, bad, 0.1)).toThrow(
        "Enter a concentration greater than 0."
      );
      expect(() => getBufferState(ACETIC_KA, 0.1, bad)).toThrow(
        "Enter a concentration greater than 0."
      );
    }
  });

  it("rejects a non-positive or non-finite Ka", () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => getBufferState(bad, 0.1, 0.1)).toThrow(
        "Enter an acid constant greater than 0."
      );
    }
  });

  it("stays finite for every shipped acid preset", () => {
    for (const preset of WEAK_PRESETS.filter(
      (entry) => entry.kind === "acid"
    )) {
      const state = getBufferState(preset.constant, 0.1, 0.1);

      expect(state.pKa).toBeCloseTo(-Math.log10(preset.constant), 10);
      expect(state.inRange).toBe(true);
      expect(Number.isFinite(state.pH)).toBe(true);
    }
  });
});
