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

describe("buffer capacity", () => {
  it("peaks when the acid and base are equimolar", () => {
    const centred = getBufferState(ACETIC_KA, 0.1, 0.1);
    const lopsided = getBufferState(ACETIC_KA, 0.15, 0.05);

    // Van Slyke: ln 10 · C/4 at the midpoint, C = 0.2 mol/L. Water adds a
    // further 4e-5 here, which is inside three decimals.
    expect(centred.beta).toBeCloseTo((Math.LN10 * 0.2) / 4, 3);
    expect(centred.beta).toBeGreaterThan(lopsided.beta);
  });

  it("scales with the total amount of buffer", () => {
    const single = getBufferState(ACETIC_KA, 0.1, 0.1);
    const doubled = getBufferState(ACETIC_KA, 0.2, 0.2);

    expect(doubled.beta / single.beta).toBeCloseTo(2, 2);
  });

  it("counts water when the buffer itself is very dilute", () => {
    const dilute = getBufferState(ACETIC_KA, 1e-6, 1e-6);
    // The buffer term alone is 2.303·C/4 = 1.15e-6 mol/L per pH unit; at
    // pH 4.74 water's own capacity is several times larger.
    const bufferAlone = (Math.LN10 * 2e-6) / 4;

    expect(dilute.beta).toBeGreaterThan(10 * bufferAlone);
  });

  it("takes a comparable amount of acid or base each way at the midpoint", () => {
    const state = getBufferState(ACETIC_KA, 0.1, 0.1);
    // One unit either way walks [A-]/C from ½ to 1/11 (or 10/11).
    const expected = 0.2 * (10 / 11 - 0.5);

    expect(state.baseToShift).toBeCloseTo(expected, 6);
    expect(state.acidToShift).toBeCloseTo(expected, 6);
  });

  it("agrees with the pH the page shows", () => {
    const state = getBufferState(ACETIC_KA, 0.2, 0.05);

    // Feeding the absorbed amount back into the mixture must move the
    // Henderson–Hasselbalch pH by exactly one unit, each way.
    const raised = getBufferState(
      ACETIC_KA,
      0.2 - state.baseToShift,
      0.05 + state.baseToShift
    );
    const lowered = getBufferState(
      ACETIC_KA,
      0.2 + state.acidToShift,
      0.05 - state.acidToShift
    );

    expect(raised.pH).toBeCloseTo(state.pH + 1, 9);
    expect(lowered.pH).toBeCloseTo(state.pH - 1, 9);
  });

  it("resists base less than acid once the ratio is 10:1", () => {
    const state = getBufferState(ACETIC_KA, 0.01, 0.1);

    expect(state.baseToShift).toBeLessThan(state.acidToShift);
    expect(state.baseToShift).toBeLessThan(0.01);
    expect(state.acidToShift).toBeGreaterThan(0.04);
  });

  it("never reports a negative amount, even past the useful ratio", () => {
    for (const [acid, base] of [
      [0.1, 0.001],
      [0.001, 0.1],
      [1, 1e-4],
    ]) {
      const state = getBufferState(ACETIC_KA, acid, base);

      expect(state.acidToShift).toBeGreaterThan(0);
      expect(state.baseToShift).toBeGreaterThan(0);
    }
  });

  it("gives every shipped acid a positive, finite capacity", () => {
    for (const preset of WEAK_PRESETS.filter(
      (entry) => entry.kind === "acid"
    )) {
      const state = getBufferState(preset.constant, 0.1, 0.1);

      expect(Number.isFinite(state.beta)).toBe(true);
      expect(state.beta).toBeGreaterThan(0);
      expect(state.acidToShift).toBeGreaterThan(0);
      expect(state.baseToShift).toBeGreaterThan(0);
    }
  });
});
