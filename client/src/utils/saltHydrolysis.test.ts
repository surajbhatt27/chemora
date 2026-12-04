import { describe, expect, it } from "vitest";
import { WEAK_PRESETS } from "./acidBase";
import {
    AMPHIPROTIC_DRIFT_LIMIT,
    SALT_PRESETS,
    amphiproticDrift,
    fromSalt,
    type SaltPreset,
    type SingleIonSalt,
} from "./saltHydrolysis";

function salt(id: string): SaltPreset {
    const found = SALT_PRESETS.find((entry) => entry.id === id);

    if (!found) throw new Error(`Missing salt preset: ${id}`);

    return found;
}

// Carbonic and phosphoric acid's salts are amphiprotic, so they are not plain
// conjugate salts.
const CONJUGATE_PRESETS = WEAK_PRESETS.filter(
    (entry) =>
        entry.id !== "carbonic-acid" && entry.id !== "phosphoric-acid"
);

function singleIon(id: string): SingleIonSalt {
    const found = salt(id);

    if (found.kind !== "acid" && found.kind !== "base") {
        throw new Error(`Not a single-ion salt: ${id}`);
    }

    return found;
}

describe("salt presets", () => {
    it("has a salt for every weak acid and base preset", () => {
        const ids = SALT_PRESETS.map((entry) => entry.id);

        for (const preset of CONJUGATE_PRESETS) {
            expect(ids).toContain(`salt-${preset.id}`);
        }

        // The eight plain conjugate salts plus bicarbonate, the two phosphate
        // salts, carbonate and ammonium acetate.
        expect(SALT_PRESETS).toHaveLength(CONJUGATE_PRESETS.length + 5);
    });

    it("keeps the conjugate constant from its parent preset", () => {
        for (const preset of CONJUGATE_PRESETS) {
            const entry = singleIon(`salt-${preset.id}`);

            expect(entry.kind).toBe(preset.kind);
            expect(entry.constant).toBe(preset.constant);
        }
    });

    it("has unique ids and non-empty labels", () => {
        const ids = SALT_PRESETS.map((entry) => entry.id);

        expect(new Set(ids).size).toBe(ids.length);

        for (const entry of SALT_PRESETS) {
            expect(entry.name.trim()).not.toBe("");
            expect(entry.formula.trim()).not.toBe("");
        }
    });
});

describe("fromSalt", () => {
    it("gives a basic solution for sodium acetate", () => {
        // Kb = Kw / Ka = 5.56e-10, so 0.1 M sits at pH ≈ 8.87.
        const state = fromSalt(singleIon("salt-acetic-acid"), 0.1);

        expect(state.pH).toBeCloseTo(8.87, 2);
        expect(state.pH).toBeGreaterThan(7);
        expect(state.nature).toBe("basic");
    });

    it("gives an acidic solution for ammonium chloride", () => {
        // Ka = Kw / Kb = 5.56e-10, so 0.1 M sits at pH ≈ 5.13.
        const state = fromSalt(singleIon("salt-ammonia"), 0.1);

        expect(state.pH).toBeCloseTo(5.13, 2);
        expect(state.pH).toBeLessThan(7);
        expect(state.nature).toBe("acidic");
    });

    it("mirrors the acid and base salt of the same pair around pH 7", () => {
        const acetate = fromSalt(singleIon("salt-acetic-acid"), 0.1);
        const ammonium = fromSalt(singleIon("salt-ammonia"), 0.1);

        expect(acetate.pH + ammonium.pH).toBeCloseTo(14, 10);
    });

    it("is more basic for the salt of a weaker acid", () => {
        const acetate = fromSalt(singleIon("salt-acetic-acid"), 0.1);
        const hypochlorite = fromSalt(singleIon("salt-hypochlorous-acid"), 0.1);

        expect(hypochlorite.pH).toBeGreaterThan(acetate.pH);
        expect(hypochlorite.pH).toBeCloseTo(10.23, 2);
    });

    it("moves half a pH unit per tenfold change in concentration", () => {
        // Acetate keeps [OH⁻] well above water's 1e-7 even at 0.01 M.
        const concentrated = fromSalt(singleIon("salt-acetic-acid"), 0.1);
        const dilute = fromSalt(singleIon("salt-acetic-acid"), 0.01);

        expect(concentrated.pH - dilute.pH).toBeCloseTo(0.5, 3);
    });

    it("reports the hydrolysed fraction of the ion", () => {
        const state = fromSalt(singleIon("salt-acetic-acid"), 0.1);

        expect("ionizedPercent" in state).toBe(true);

        if (!("ionizedPercent" in state)) return;

        expect(state.ionizedPercent).toBeCloseTo(0.007453, 5);
        expect(state.approximationValid).toBe(true);
    });

    it("uses the second ionisation for sodium carbonate", () => {
        // Kb1 = Kw / Ka2 = 2.13e-4, so 0.1 M sits at pH ≈ 11.65.
        const state = fromSalt(singleIon("salt-carbonate"), 0.1);

        expect(state.pH).toBeCloseTo(11.65, 2);
        expect(state.nature).toBe("basic");
    });

    it("treats bicarbonate as amphiprotic, not as first-stage hydrolysis", () => {
        // ½(pKa1 + pKa2) = ½(6.37 + 10.33) = 8.35, not the 9.68 that Kw/Ka1
        // would give by pretending HCO₃⁻ only acts as a base.
        const state = fromSalt(salt("salt-bicarbonate"), 0.1);

        expect(state.pH).toBeCloseTo(8.35, 2);
        expect(state.nature).toBe("basic");
        expect("ionizedPercent" in state).toBe(false);
    });

    it("holds an amphiprotic salt's pH steady at ordinary concentrations", () => {
        const concentrated = fromSalt(salt("salt-bicarbonate"), 0.1);
        const dilute = fromSalt(salt("salt-bicarbonate"), 0.01);

        expect(Math.abs(dilute.pH - concentrated.pH)).toBeLessThan(0.01);
        expect(concentrated.pH).toBeGreaterThan(7);
        expect(concentrated.pH).toBeLessThan(9);
    });

    it("treats the phosphate salts as amphiprotic", () => {
        // ½(pKa1 + pKa2) = 4.67 for H2PO4⁻ and ½(pKa2 + pKa3) = 9.78 for
        // HPO4²⁻, before water's small pull toward 7 at 0.1 M.
        const dihydrogen = fromSalt(salt("salt-dihydrogen-phosphate"), 0.1);
        const hydrogen = fromSalt(salt("salt-hydrogen-phosphate"), 0.1);

        expect(dihydrogen.pH).toBeCloseTo(4.69, 1);
        expect(dihydrogen.nature).toBe("acidic");
        expect(hydrogen.pH).toBeCloseTo(9.74, 1);
        expect(hydrogen.nature).toBe("basic");
    });

    it("pulls an amphiprotic salt back toward water once dilute", () => {
        const concentrated = fromSalt(salt("salt-bicarbonate"), 0.1);
        const micro = fromSalt(salt("salt-bicarbonate"), 1e-6);
        const nanomolar = fromSalt(salt("salt-bicarbonate"), 1e-8);

        expect(micro.pH).toBeLessThan(concentrated.pH);
        expect(micro.pH).toBeCloseTo(7.26, 1);
        expect(nanomolar.pH).toBeCloseTo(7, 1);
    });

    it("gives a near-neutral pH for a salt whose ions both hydrolyse", () => {
        const state = fromSalt(salt("salt-ammonium-acetate"), 0.1);
        const dilute = fromSalt(salt("salt-ammonium-acetate"), 1e-4);

        expect(state.pH).toBeCloseTo(7, 6);
        expect(dilute.pH).toBeCloseTo(state.pH, 10);
        expect("ionizedPercent" in state).toBe(false);
    });

    it("measures how far dilution has moved the midpoint pH", () => {
        expect(amphiproticDrift(salt("salt-bicarbonate"), 0.1)).toBeLessThan(
            AMPHIPROTIC_DRIFT_LIMIT
        );
        expect(amphiproticDrift(salt("salt-bicarbonate"), 1e-6)).toBeCloseTo(
            1.09,
            1
        );
        expect(
            amphiproticDrift(salt("salt-bicarbonate"), 1e-4)
        ).toBeGreaterThan(AMPHIPROTIC_DRIFT_LIMIT);
        expect(amphiproticDrift(salt("salt-bicarbonate"), 1e-3)).toBeLessThan(
            AMPHIPROTIC_DRIFT_LIMIT
        );
        expect(amphiproticDrift(salt("salt-acetic-acid"), 1e-6)).toBe(0);
    });

    it("approaches neutral water as the salt is diluted", () => {
        const state = fromSalt(singleIon("salt-acetic-acid"), 1e-6);

        expect(state.pH).toBeCloseTo(7, 1);
    });

    it("rejects a concentration that is not positive or not finite", () => {
        const acetate = singleIon("salt-acetic-acid");

        expect(() => fromSalt(acetate, 0)).toThrow(
            "Enter a concentration greater than 0."
        );
        expect(() => fromSalt(acetate, -1)).toThrow(
            "Enter a concentration greater than 0."
        );
        expect(() => fromSalt(acetate, Number.NaN)).toThrow(
            "Enter a concentration greater than 0."
        );
    });
});
