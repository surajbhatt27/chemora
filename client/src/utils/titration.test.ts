import { describe, expect, it } from "vitest";
import { WEAK_PRESETS, fromStrongBase, fromWeakAcid } from "./acidBase";
import { SALT_PRESETS, fromSalt } from "./saltHydrolysis";
import { getTitration, phAtVolume, type TitrationInput } from "./titration";

const ACETIC = 1.8e-5;
// 40 + 60 + 40 samples across the three segments, plus the final point.
const CURVE_POINTS = 141;

const acetic: TitrationInput = {
  ka: ACETIC,
  acid: 0.1,
  volume: 25,
  titrant: 0.1,
};

describe("weak acid titrated with a strong base", () => {
  const state = getTitration(acetic);

  it("puts equivalence where the amounts neutralise each other", () => {
    // 25 mL of 0.1 M acid needs 25 mL of 0.1 M base.
    expect(state.equivalences).toHaveLength(1);
    expect(state.equivalences[0].volume).toBeCloseTo(25, 9);
    expect(state.halfEquivalenceVolume).toBeCloseTo(12.5, 9);
    expect(state.maxVolume).toBeCloseTo(50, 9);
  });

  it("starts at the weak acid's own pH", () => {
    const start = phAtVolume(acetic, 0);

    expect(start).toBeCloseTo(fromWeakAcid(0.1, ACETIC).pH, 6);
    expect(start).toBeLessThan(7);
  });

  it("sits at pKa half way to equivalence", () => {
    // The buffer region: [HA] = [A-], so pH = pKa.
    expect(state.pKa[0]).toBeCloseTo(4.7447, 3);
    expect(Math.abs(state.halfEquivalencePH - state.pKa[0])).toBeLessThan(
      0.02
    );
  });

  it("reaches the salt's pH at equivalence", () => {
    // All the acid is sodium acetate, at half its starting concentration.
    const acetate = SALT_PRESETS.find(
      (entry) => entry.id === "salt-acetic-acid"
    );
    expect(acetate).toBeDefined();

    expect(state.equivalences[0].pH).toBeCloseTo(
      fromSalt(acetate!, 0.05).pH,
      4
    );
    expect(state.equivalences[0].pH).toBeGreaterThan(7);
  });

  it("settles onto the strong base past equivalence", () => {
    // 2Veq leaves 0.0333 M of unreacted base (all the acid is now A-).
    expect(phAtVolume(acetic, 50)).toBeCloseTo(
      fromStrongBase(2.5 / 75).pH,
      2
    );
  });

  it("solves the mixture exactly when the buffer formula would fail", () => {
    // Ka = 1 makes the acid nearly strong: at half equivalence there is no
    // pH = pKa plateau, and only the charge balance gets the answer right.
    const strong: TitrationInput = { ...acetic, ka: 1 };

    expect(phAtVolume(strong, 12.5)).toBeCloseTo(1.5, 1);
  });

  it("jumps steeply across the equivalence point", () => {
    const equivalence = state.equivalences[0].volume;
    const justBefore = phAtVolume(acetic, equivalence * 0.99);
    const justAfter = phAtVolume(acetic, equivalence * 1.01);

    expect(justAfter - justBefore).toBeGreaterThan(2);
  });

  it("never falls as base is added", () => {
    for (let index = 1; index < state.curve.length; index += 1) {
      expect(state.curve[index].pH).toBeGreaterThanOrEqual(
        state.curve[index - 1].pH
      );
    }
  });
});

describe("the curve", () => {
  const state = getTitration(acetic);

  it("runs from no base to twice equivalence", () => {
    expect(state.curve).toHaveLength(CURVE_POINTS);
    expect(state.curve[0].volume).toBe(0);
    expect(state.curve[state.curve.length - 1].volume).toBeCloseTo(50, 9);
  });

  it("is sampled in increasing volume with a usable pH", () => {
    state.curve.forEach((point, index) => {
      if (index > 0) {
        expect(point.volume).toBeGreaterThan(state.curve[index - 1].volume);
      }

      expect(Number.isFinite(point.pH)).toBe(true);
      expect(point.pH).toBeGreaterThan(-1);
      expect(point.pH).toBeLessThan(15);
    });
  });
});

describe("diprotic acid", () => {
  // Carbonic acid: Ka1 4.3e-7, Ka2 4.7e-11.
  const carbonic: TitrationInput = {
    ka: 4.3e-7,
    ka2: 4.7e-11,
    acid: 0.1,
    volume: 25,
    titrant: 0.1,
  };

  const state = getTitration(carbonic);

  it("puts one equivalence point at each proton", () => {
    expect(state.equivalences).toHaveLength(2);
    expect(state.equivalences[0].volume).toBeCloseTo(25, 9);
    expect(state.equivalences[1].volume).toBeCloseTo(50, 9);
    expect(state.maxVolume).toBeCloseTo(75, 9);
  });

  it("sets the first equivalence at the amphiprotic midpoint", () => {
    const bicarbonate = SALT_PRESETS.find(
      (entry) => entry.id === "salt-bicarbonate"
    );
    expect(bicarbonate).toBeDefined();

    // HCO3- at 0.05 mol/L sits at ½(pKa1 + pKa2) = 8.35.
    expect(state.equivalences[0].pH).toBeCloseTo(
      fromSalt(bicarbonate!, 0.05).pH,
      3
    );
    expect(state.equivalences[0].pH).toBeCloseTo(8.35, 1);
  });

  it("sets the second equivalence at the carbonate salt's pH", () => {
    const carbonate = SALT_PRESETS.find(
      (entry) => entry.id === "salt-carbonate"
    );
    expect(carbonate).toBeDefined();

    // CO3²- at 1/30 mol/L, past the point where the 5% shortcut holds.
    expect(state.equivalences[1].pH).toBeCloseTo(
      fromSalt(carbonate!, 1 / 30).pH,
      3
    );
    expect(state.equivalences[1].pH).toBeGreaterThan(11);
  });

  it("buffers at each pKa", () => {
    expect(Math.abs(state.halfEquivalencePH - state.pKa[0])).toBeLessThan(
      0.02
    );
    // Half way between the equivalence points is the HCO3-/CO3²- midpoint.
    expect(phAtVolume(carbonic, 37.5)).toBeCloseTo(state.pKa[1], 1);
  });

  it("reads the shipped phosphoric acid preset", () => {
    const phosphoric = WEAK_PRESETS.find(
      (entry) => entry.id === "phosphoric-acid"
    );
    expect(phosphoric?.ka2).toBeGreaterThan(0);
    expect(phosphoric?.ka3).toBeGreaterThan(0);

    const state = getTitration({
      ka: phosphoric!.constant,
      ka2: phosphoric!.ka2,
      acid: 0.1,
      volume: 25,
      titrant: 0.1,
    });

    // The two-proton model: H2PO4- at 4.70, HPO4²- at 9.86.
    expect(state.equivalences).toHaveLength(2);
    expect(state.equivalences[0].pH).toBeCloseTo(4.7, 1);
    expect(state.equivalences[1].pH).toBeCloseTo(9.86, 1);
  });

  it("samples past the second equivalence", () => {
    expect(state.curve).toHaveLength(181);
    expect(state.curve[state.curve.length - 1].volume).toBeCloseTo(75, 9);
  });
});

describe("water included", () => {
  it("keeps a very dilute acid acidic with no base added", () => {
    const dilute: TitrationInput = { ...acetic, acid: 1e-8, titrant: 1e-8 };

    expect(phAtVolume(dilute, 0)).toBeCloseTo(
      fromWeakAcid(1e-8, ACETIC).pH,
      6
    );
    expect(phAtVolume(dilute, 0)).toBeLessThan(7);
    expect(phAtVolume(dilute, 0)).toBeGreaterThan(6.9);
  });

  it("returns to neutral when the excess base is as dilute as the acid", () => {
    // At twice equivalence the excess base is 3.3e-9 M, so water sets the pH.
    const dilute: TitrationInput = { ...acetic, acid: 1e-8, titrant: 1e-8 };

    expect(phAtVolume(dilute, 50)).toBeCloseTo(
      fromStrongBase(1e-8 / 3).pH,
      2
    );
    expect(phAtVolume(dilute, 50)).toBeLessThan(7.1);
  });
});

describe("input checks", () => {
  it("rejects a non-positive acid, base or volume", () => {
    expect(() => getTitration({ ...acetic, ka: 0 })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getTitration({ ...acetic, acid: -1 })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getTitration({ ...acetic, titrant: 0 })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getTitration({ ...acetic, volume: 0 })).toThrow(
      "Enter a volume greater than 0."
    );
  });

  it("rejects a negative added volume", () => {
    expect(() => phAtVolume(acetic, -1)).toThrow(
      "Enter an added volume of 0 or more."
    );
  });
});
