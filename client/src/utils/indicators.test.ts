import { describe, expect, it } from "vitest";
import { WEAK_PRESETS } from "./acidBase";
import { INDICATORS, closestIndicator, indicatorsIn } from "./indicators";
import { getTitration } from "./titration";

const idsIn = (curve: { volume: number; pH: number }[], volumes: number[]) =>
  indicatorsIn(curve, volumes).map((entry) => entry.id);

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

describe("indicatorsIn", () => {
  const step = [
    { volume: 10, pH: 6 },
    { volume: 24.5, pH: 6 },
    { volume: 25, pH: 8.7 },
    { volume: 25.5, pH: 11 },
    { volume: 40, pH: 11.4 },
  ];

  it("keeps an indicator the curve crosses quickly near the equivalence", () => {
    // 6.0 to 7.6 takes about 0.05 mL of the 25 mL step, just below it; 8.2 to
    // 10.0 takes 0.4 mL across it. Both are sharp endpoints, methyl orange's
    // 3.1 is never reached.
    expect(idsIn(step, [25])).toEqual([
      "bromothymol-blue",
      "phenolphthalein",
    ]);
  });

  it("drops an indicator the curve crosses along the buffer region", () => {
    const buffered = [
      { volume: 0, pH: 2.9 },
      { volume: 5, pH: 3.1 },
      { volume: 20, pH: 4.4 },
      { volume: 25, pH: 8.7 },
      { volume: 30, pH: 11 },
    ];

    // Methyl orange's 3.1–4.4 is crossed between 5 and 20 mL, nowhere near 25.
    expect(idsIn(buffered, [25])).toEqual([]);
  });

  it("needs the change to land near the equivalence", () => {
    const early = [
      { volume: 9, pH: 6 },
      { volume: 9.2, pH: 6 },
      { volume: 9.5, pH: 8.7 },
      { volume: 10, pH: 11 },
    ];

    // A sharp crossing, but at 10 mL rather than the 25 mL asked about.
    expect(idsIn(early, [25])).toEqual([]);
  });

  it("has nothing to offer when the curve never reaches a range", () => {
    expect(
      idsIn(
        [
          { volume: 0, pH: 1 },
          { volume: 50, pH: 6 },
        ],
        [25]
      )
    ).toEqual([]);
  });

  it("keeps only phenolphthalein for acetic acid", () => {
    const acetic = WEAK_PRESETS.find((entry) => entry.id === "acetic-acid");
    const state = getTitration({
      constants: [acetic!.constant],
      acid: 0.1,
      volume: 25,
      titrant: 0.1,
    });

    expect(idsIn(state.curve, state.equivalences.map((p) => p.volume))).toEqual(
      ["phenolphthalein"]
    );
  });

  it("keeps phenolphthalein for hydrofluoric acid, whose change starts just past the step", () => {
    const acid = WEAK_PRESETS.find((entry) => entry.id === "hydrofluoric-acid");
    const state = getTitration({
      constants: [acid!.constant],
      acid: 0.1,
      volume: 25,
      titrant: 0.1,
    });

    // 8.2 to 10.0 is crossed in 0.3% of the step, but it starts just after it.
    expect(
      idsIn(state.curve, state.equivalences.map((p) => p.volume))
    ).toContain("phenolphthalein");
  });

  it("finds nothing for phosphoric acid's first step", () => {
    const acid = WEAK_PRESETS.find((entry) => entry.id === "phosphoric-acid");
    const state = getTitration({
      constants: [acid!.constant, ...acid!.extraConstants!],
      acid: 0.1,
      volume: 25,
      titrant: 0.1,
    });

    // The nearest change, methyl red's 4.4 to 6.2, still takes 9.7% of the step.
    expect(idsIn(state.curve, state.equivalences.map((p) => p.volume))).toEqual(
      []
    );
  });
});

describe("closestIndicator", () => {
  it("names the range nearest the step when nothing fits", () => {
    // Phosphoric acid's first step at pH 4.70: methyl orange ends at 4.4.
    expect(closestIndicator([4.7])?.id).toBe("methyl-orange");
  });

  it("picks the indicator used for a carbonate step", () => {
    // Carbonic acid's first step at pH 8.35: phenolphthalein starts at 8.2.
    expect(closestIndicator([8.35])?.id).toBe("phenolphthalein");
  });

  it("has nothing to name without a step", () => {
    expect(closestIndicator([])).toBeNull();
  });
});
