import { describe, expect, it } from "vitest";
import {
  KW,
  WEAK_PRESETS,
  fromHydrogen,
  fromHydroxide,
  fromPH,
  fromPOH,
  fromStrongAcid,
  fromStrongBase,
  fromWeakAcid,
  fromWeakBase,
} from "./acidBase";

describe("pH <-> pOH conversions", () => {
  it("turns pH 7 into neutral water", () => {
    const state = fromPH(7);
    expect(state.pH).toBeCloseTo(7, 6);
    expect(state.pOH).toBeCloseTo(7, 6);
    expect(state.hydrogen).toBeCloseTo(1e-7, 12);
    expect(state.hydroxide).toBeCloseTo(1e-7, 12);
    expect(state.nature).toBe("neutral");
  });

  it("converts an acidic pH into [H+] and [OH-]", () => {
    const state = fromPH(3);
    expect(state.hydrogen).toBeCloseTo(1e-3, 12);
    expect(state.hydroxide).toBeCloseTo(1e-11, 14);
    expect(state.pOH).toBeCloseTo(11, 6);
    expect(state.nature).toBe("acidic");
  });

  it("flags a pH above 7 as basic", () => {
    expect(fromPH(11.5).nature).toBe("basic");
  });

  it("mirrors the conversion from pOH", () => {
    const state = fromPOH(2);
    expect(state.pH).toBeCloseTo(12, 6);
    expect(state.hydroxide).toBeCloseTo(1e-2, 12);
    expect(state.nature).toBe("basic");
  });

  it("round-trips pH and pOH", () => {
    const state = fromPOH(4.2);
    expect(fromPH(state.pH).pOH).toBeCloseTo(4.2, 6);
  });

  it("keeps [H+] * [OH-] at Kw", () => {
    const state = fromPH(2.5);
    expect(state.hydrogen * state.hydroxide).toBeCloseTo(KW, 20);
  });

  it("accepts concentrations outside 0-14", () => {
    const state = fromPH(-0.5);
    expect(state.hydrogen).toBeCloseTo(3.1623, 3);
    expect(state.nature).toBe("acidic");
  });
});

describe("concentrations", () => {
  it("converts [H+] and [OH-] directly", () => {
    expect(fromHydrogen(0.01).pH).toBeCloseTo(2, 6);
    expect(fromHydroxide(0.01).pH).toBeCloseTo(12, 6);
  });

  it("rejects a concentration that is not positive", () => {
    for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => fromHydrogen(value)).toThrow("Enter a concentration greater than 0.");
      expect(() => fromHydroxide(value)).toThrow("Enter a concentration greater than 0.");
    }
  });

  it("rejects magnitudes it cannot represent", () => {
    expect(() => fromPH(400)).toThrow("That value is outside the range this tool can handle.");
    expect(() => fromPH(-400)).toThrow("That value is outside the range this tool can handle.");
    expect(() => fromPH(Number.NaN)).toThrow("That value is outside the range this tool can handle.");
    expect(() => fromPOH(Number.POSITIVE_INFINITY)).toThrow("That value is outside the range this tool can handle.");
  });
});

describe("strong acids and bases", () => {
  it("treats [H+] as the acid concentration", () => {
    expect(fromStrongAcid(0.001).pH).toBeCloseTo(3, 6);
    expect(fromStrongAcid(0.001).nature).toBe("acidic");
  });

  it("treats [OH-] as the base concentration", () => {
    const state = fromStrongBase(0.001);
    expect(state.pOH).toBeCloseTo(3, 6);
    expect(state.pH).toBeCloseTo(11, 6);
  });

  it("still rejects a missing concentration", () => {
    expect(() => fromStrongAcid(0)).toThrow("Enter a concentration greater than 0.");
    expect(() => fromStrongBase(-0.001)).toThrow("Enter a concentration greater than 0.");
  });
});

describe("weak acids", () => {
  it("solves acetic acid at 0.1 M", () => {
    const state = fromWeakAcid(0.1, 1.8e-5);
    expect(state.pH).toBeCloseTo(2.875, 2);
    expect(state.hydrogen).toBeCloseTo(1.3327e-3, 6);
    expect(state.ionizedPercent).toBeCloseTo(1.3327, 3);
    expect(state.approximationValid).toBe(true);
    expect(state.nature).toBe("acidic");
  });

  it("agrees with the sqrt(Ka*C) shortcut when little is ionized", () => {
    const ka = 1.8e-5;
    const state = fromWeakAcid(0.1, ka);
    expect(state.hydrogen).toBeCloseTo(Math.sqrt(ka * 0.1), 4);
  });

  it("solves exactly when the 5% approximation fails", () => {
    const state = fromWeakAcid(0.1, 1e-2);
    expect(state.ionizedPercent).toBeCloseTo(27.02, 1);
    expect(state.approximationValid).toBe(false);
    expect(state.pH).toBeCloseTo(1.568, 2);
  });

  it("never ionizes more than the amount dissolved", () => {
    const state = fromWeakAcid(0.001, 1);
    expect(state.hydrogen).toBeLessThan(0.001);
    expect(state.ionizedPercent).toBeLessThan(100);
  });

  it("rejects a non-positive or invalid Ka", () => {
    for (const ka of [0, -1e-5, Number.NaN]) {
      expect(() => fromWeakAcid(0.1, ka)).toThrow("Enter an acid or base constant greater than 0.");
    }
  });
});

describe("weak bases", () => {
  it("solves ammonia at 0.1 M", () => {
    const state = fromWeakBase(0.1, 1.8e-5);
    expect(state.pOH).toBeCloseTo(2.875, 2);
    expect(state.pH).toBeCloseTo(11.125, 2);
    expect(state.hydroxide).toBeCloseTo(1.3327e-3, 6);
    expect(state.approximationValid).toBe(true);
    expect(state.nature).toBe("basic");
  });

  it("reports the ionized fraction of the base", () => {
    const state = fromWeakBase(0.1, 1e-2);
    expect(state.ionizedPercent).toBeCloseTo(27.02, 1);
    expect(state.approximationValid).toBe(false);
  });

  it("rejects a non-positive or invalid Kb", () => {
    expect(() => fromWeakBase(0.1, 0)).toThrow("Enter an acid or base constant greater than 0.");
    expect(() => fromWeakBase(0, 1e-5)).toThrow("Enter a concentration greater than 0.");
  });
});

describe("weak species presets", () => {
  it("has unique ids and positive constants", () => {
    const ids = WEAK_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(WEAK_PRESETS.every((preset) => preset.constant > 0)).toBe(true);
  });

  it("offers both acids and bases", () => {
    const kinds = new Set(WEAK_PRESETS.map((preset) => preset.kind));
    expect(kinds).toEqual(new Set(["acid", "base"]));
  });

  it("computes a preset end to end", () => {
    const acid = WEAK_PRESETS.find((preset) => preset.id === "acetic-acid");
    const base = WEAK_PRESETS.find((preset) => preset.id === "ammonia");
    expect(acid).toBeDefined();
    expect(base).toBeDefined();

    expect(fromWeakAcid(0.1, acid!.constant).pH).toBeCloseTo(2.875, 2);
    expect(fromWeakBase(0.1, base!.constant).pH).toBeCloseTo(11.125, 2);
  });
});
