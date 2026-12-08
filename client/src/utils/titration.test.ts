import { describe, expect, it } from "vitest";
import {
  KW,
  WEAK_PRESETS,
  fromStrongAcid,
  fromStrongBase,
  fromWeakAcid,
  fromWeakBase,
} from "./acidBase";
import { SALT_PRESETS, fromSalt } from "./saltHydrolysis";
import {
  getBaseTitration,
  getTitration,
  type BaseTitrationInput,
  type TitrationInput,
} from "./titration";

const ACETIC = 1.8e-5;

const acetic: TitrationInput = {
  constants: [ACETIC],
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
    const start = state.curve[0].pH;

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
    const end = state.curve[state.curve.length - 1];

    expect(end.pH).toBeCloseTo(fromStrongBase(2.5 / 75).pH, 2);
  });

  it("solves the mixture exactly when the buffer formula would fail", () => {
    // Ka = 1 makes the acid nearly strong: at half equivalence there is no
    // pH = pKa plateau, and only the charge balance gets the answer right.
    const strong: TitrationInput = { ...acetic, constants: [1] };

    expect(getTitration(strong).halfEquivalencePH).toBeCloseTo(1.5, 1);
  });

  it("jumps steeply across the equivalence point", () => {
    // The recorded window is 2% either side of the equivalence volume.
    expect(state.equivalences[0].jump).toBeGreaterThan(2);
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

  it("runs from no base to one step past the last proton", () => {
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

  it("is sampled finely enough to draw a smooth line", () => {
    // Under 1.3 mL between points, so no stretch of the curve is a guess.
    for (let index = 1; index < state.curve.length; index += 1) {
      expect(
        state.curve[index].volume - state.curve[index - 1].volume
      ).toBeLessThan(1.3);
    }
  });
});

describe("diprotic acid", () => {
  // Carbonic acid: Ka1 4.3e-7, Ka2 4.7e-11.
  const carbonic: TitrationInput = {
    constants: [4.3e-7, 4.7e-11],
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
    const midpoint = state.curve.reduce(
      (nearest, point) =>
        Math.abs(point.volume - 37.5) < Math.abs(nearest.volume - 37.5)
          ? point
          : nearest,
      state.curve[0]
    );

    expect(midpoint.pH).toBeCloseTo(state.pKa[1], 1);
  });

  it("samples past the second equivalence", () => {
    expect(state.curve[state.curve.length - 1].volume).toBeCloseTo(75, 9);
  });

  it("has a shallow second step, as an amphiprotic acid does", () => {
    const [first, second] = state.equivalences;

    expect(first.jump).toBeGreaterThan(0.5);
    // Each step is measured over 2% of its own equivalence volume, so the
    // carbonate window is twice the bicarbonate one: 0.23 against 0.76.
    expect(second.jump).toBeLessThan(first.jump / 2);
  });
});

describe("three protons with well separated constants", () => {
  // Ka 1e-2, 1e-5, 1e-9: pKa1 2, pKa2 5, pKa3 9.
  const input: TitrationInput = {
    constants: [1e-2, 1e-5, 1e-9],
    acid: 0.1,
    volume: 25,
    titrant: 0.1,
  };

  const state = getTitration(input);

  it("puts the first two steps at the amphiprotic midpoints", () => {
    // Each ion between two jumps sits at ½(pKa + pKa of the next proton).
    expect(state.equivalences).toHaveLength(3);
    expect(state.equivalences[0].pH).toBeCloseTo((2 + 5) / 2, 1);
    expect(state.equivalences[1].pH).toBeCloseTo((5 + 9) / 2, 1);
  });

  it("treats the last ion as a weak base", () => {
    // A³⁻ has only Kb = Kw/Ka3 = 1e-5, in 1/30 mol/L of solution.
    expect(state.equivalences[2].pH).toBeCloseTo(10.7, 1);
  });

  it("gives every step a visible jump", () => {
    state.equivalences.forEach((point) => {
      expect(point.jump).toBeGreaterThan(0.2);
    });
  });
});

describe("triprotic acid", () => {
  const phosphoric = WEAK_PRESETS.find(
    (entry) => entry.id === "phosphoric-acid"
  );

  const input: TitrationInput = {
    constants: [phosphoric!.constant, ...phosphoric!.extraConstants!],
    acid: 0.1,
    volume: 25,
    titrant: 0.1,
  };

  const state = getTitration(input);

  it("marks one equivalence point at each of the three protons", () => {
    expect(phosphoric?.extraConstants).toHaveLength(2);
    expect(state.equivalences).toHaveLength(3);
    expect(state.equivalences[0].volume).toBeCloseTo(25, 9);
    expect(state.equivalences[1].volume).toBeCloseTo(50, 9);
    expect(state.equivalences[2].volume).toBeCloseTo(75, 9);
    expect(state.maxVolume).toBeCloseTo(100, 9);
  });

  it("reads H2PO4- 4.70, HPO4²- 9.67 and PO4³- 12.18", () => {
    expect(state.equivalences[0].pH).toBeCloseTo(4.7, 1);
    expect(state.equivalences[1].pH).toBeCloseTo(9.67, 1);
    expect(state.equivalences[2].pH).toBeCloseTo(12.18, 1);
  });

  it("includes the third proton in the starting pH", () => {
    // Ka3 barely matters here, but the charge balance must agree with the
    // monoprotic solver that ignores Ka2 and Ka3 entirely.
    expect(state.curve[0].pH).toBeCloseTo(
      fromWeakAcid(0.1, phosphoric!.constant).pH,
      3
    );
  });

  it("has a visible step at the first two protons only", () => {
    expect(state.equivalences[0].jump).toBeGreaterThan(1);
    expect(state.equivalences[1].jump).toBeGreaterThan(1);
    // Ka3 is small enough that PO4³- never dominates at this concentration,
    // so the third equivalence is a bend rather than a jump.
    expect(state.equivalences[2].jump).toBeLessThan(0.1);
  });

  it("moves the second step from the two-proton answer", () => {
    // Leaving Ka3 out gave 9.86; the third proton takes 0.19 pH off it.
    const diprotic = getTitration({
      ...input,
      constants: input.constants.slice(0, 2),
    });

    expect(diprotic.equivalences[1].pH - state.equivalences[1].pH).toBeCloseTo(
      0.19,
      1
    );
  });
});

describe("weak base titrated with a strong acid", () => {
  // Ammonia: Kb 1.8e-5, so its conjugate acid has Ka = 5.6e-10.
  const ammonia: BaseTitrationInput = {
    kb: 1.8e-5,
    base: 0.1,
    volume: 25,
    titrant: 0.1,
  };

  const state = getBaseTitration(ammonia);

  it("runs downward from the base's own pH", () => {
    expect(state.direction).toBe("down");
    expect(state.curve[0].pH).toBeCloseTo(
      fromWeakBase(0.1, 1.8e-5).pH,
      6
    );
    expect(state.curve[0].pH).toBeGreaterThan(10);
  });

  it("puts equivalence where the amounts neutralise each other", () => {
    // 25 mL of 0.1 M base needs 25 mL of 0.1 M acid.
    expect(state.equivalences).toHaveLength(1);
    expect(state.equivalences[0].volume).toBeCloseTo(25, 9);
    expect(state.halfEquivalenceVolume).toBeCloseTo(12.5, 9);
    expect(state.maxVolume).toBeCloseTo(50, 9);
  });

  it("sits at the conjugate acid's pKa half way there", () => {
    // [B] = [BH+], so pH = pKa of BH+ = 14 - pKb = 9.25.
    expect(state.pKa[0]).toBeCloseTo(9.255, 2);
    expect(state.halfEquivalencePH).toBeCloseTo(9.255, 2);
    expect(Math.abs(state.halfEquivalencePH - state.pKa[0])).toBeLessThan(
      0.02
    );
  });

  it("leaves an acidic conjugate acid at equivalence", () => {
    // All 0.05 M of the base is now BH+, a weak acid.
    expect(state.equivalences[0].pH).toBeCloseTo(
      fromWeakAcid(0.05, KW / 1.8e-5).pH,
      3
    );
    expect(state.equivalences[0].pH).toBeLessThan(7);
  });

  it("settles onto the strong acid past equivalence", () => {
    // 2Veq leaves 0.0333 M of unreacted acid (all the base is now BH+).
    expect(state.curve[state.curve.length - 1].pH).toBeCloseTo(
      fromStrongAcid(2.5 / 75).pH,
      2
    );
  });

  it("jumps steeply and never rises", () => {
    expect(state.equivalences[0].jump).toBeGreaterThan(2);

    for (let index = 1; index < state.curve.length; index += 1) {
      expect(state.curve[index].pH).toBeLessThanOrEqual(
        state.curve[index - 1].pH
      );
    }
  });

  it("reads the shipped ammonia preset", () => {
    const preset = WEAK_PRESETS.find((entry) => entry.id === "ammonia");
    expect(preset).toBeDefined();

    const fromPreset = getBaseTitration({ ...ammonia, kb: preset!.constant });

    expect(fromPreset.equivalences[0].pH).toBeCloseTo(5.28, 1);
    expect(fromPreset.halfEquivalencePH).toBeCloseTo(9.25, 1);
  });

});

describe("water included", () => {
  it("keeps a very dilute acid acidic with no base added", () => {
    const dilute: TitrationInput = { ...acetic, acid: 1e-8, titrant: 1e-8 };

    const start = getTitration(dilute).curve[0].pH;

    expect(start).toBeCloseTo(fromWeakAcid(1e-8, ACETIC).pH, 6);
    expect(start).toBeLessThan(7);
    expect(start).toBeGreaterThan(6.9);
  });

  it("loses its visible step when the acid is very dilute", () => {
    // A micromolar acid has almost nothing left to give at equivalence.
    const dilute: TitrationInput = { ...acetic, acid: 1e-6, titrant: 1e-6 };

    expect(getTitration(dilute).equivalences[0].jump).toBeLessThan(0.1);
  });

  it("returns to neutral when the excess base is as dilute as the acid", () => {
    // At twice equivalence the excess base is 3.3e-9 M, so water sets the pH.
    const dilute: TitrationInput = { ...acetic, acid: 1e-8, titrant: 1e-8 };

    const curve = getTitration(dilute).curve;
    const end = curve[curve.length - 1];

    expect(end.pH).toBeCloseTo(fromStrongBase(1e-8 / 3).pH, 2);
    expect(end.pH).toBeLessThan(7.1);
  });
});

describe("input checks", () => {
  it("rejects a non-positive acid, constant or volume", () => {
    expect(() => getTitration({ ...acetic, constants: [0] })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getTitration({ ...acetic, constants: [] })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getTitration({ ...acetic, constants: [1, -1] })).toThrow(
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

  it("checks the base side the same way", () => {
    const ammonia = { kb: 1.8e-5, base: 0.1, volume: 25, titrant: 0.1 };

    expect(() => getBaseTitration({ ...ammonia, kb: 0 })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getBaseTitration({ ...ammonia, titrant: -1 })).toThrow(
      "Enter a concentration greater than 0."
    );
    expect(() => getBaseTitration({ ...ammonia, volume: 0 })).toThrow(
      "Enter a volume greater than 0."
    );
  });
});
