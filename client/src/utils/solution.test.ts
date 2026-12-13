import { describe, expect, it } from "vitest";
import { getDilution, getPreparation } from "./solution";
import { getMolarMass } from "./molarMass";
import { molarityFromMass } from "./massConcentration";

describe("getPreparation", () => {
    it("gives the moles and grams for a target concentration", () => {
        const { moles, grams } = getPreparation(0.1, 250, 40);

        expect(moles).toBeCloseTo(0.025, 10);
        expect(grams).toBeCloseTo(1, 10);
    });

    it("scales with the volume", () => {
        expect(getPreparation(0.5, 1000, 58.44).grams).toBeCloseTo(29.22, 10);
        expect(getPreparation(2, 50, 100).grams).toBeCloseTo(10, 10);
    });

    it("agrees with a real salt's molar mass", () => {
        const { grams } = getPreparation(
            0.2,
            500,
            getMolarMass("CH3COONa")
        );

        // Weighing that mass back into the same volume gives the concentration.
        expect(molarityFromMass(grams, 500, getMolarMass("CH3COONa"))).toBeCloseTo(
            0.2,
            10
        );
    });

    it("rejects a concentration that is not positive", () => {
        for (const molarity of [0, -0.1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(() => getPreparation(molarity, 250, 40)).toThrow(
                "Enter a concentration greater than 0."
            );
        }
    });

    it("rejects a volume that is not positive", () => {
        for (const volume of [0, -250, Number.NaN]) {
            expect(() => getPreparation(0.1, volume, 40)).toThrow(
                "Enter a volume greater than 0."
            );
        }
    });

    it("rejects a missing molar mass", () => {
        expect(() => getPreparation(0.1, 250, 0)).toThrow(
            "This substance has no molar mass to convert from."
        );
    });
});

describe("getDilution", () => {
    it("takes one tenth of the stock to dilute ten times", () => {
        const { stockVolume, water } = getDilution(1, 0.1, 500);

        expect(stockVolume).toBeCloseTo(50, 10);
        expect(water).toBeCloseTo(450, 10);
    });

    it("keeps the solute amount the same on both sides", () => {
        const { stockVolume } = getDilution(2, 0.5, 100);

        expect(stockVolume).toBeCloseTo(25, 10);
        expect(2 * (stockVolume / 1000)).toBeCloseTo(0.5 * 0.1, 10);
    });

    it("adds no water when the target equals the stock", () => {
        const { stockVolume, water } = getDilution(0.5, 0.5, 250);

        expect(stockVolume).toBeCloseTo(250, 10);
        expect(water).toBeCloseTo(0, 10);
    });

    it("rejects a stock concentration that is not positive", () => {
        for (const stock of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(() => getDilution(stock, 0.1, 500)).toThrow(
                "Enter a stock concentration greater than 0."
            );
        }
    });

    it("rejects a target concentration that is not positive", () => {
        expect(() => getDilution(1, 0, 500)).toThrow(
            "Enter a target concentration greater than 0."
        );
    });

    it("rejects a final volume that is not positive", () => {
        for (const volume of [0, -500, Number.NaN]) {
            expect(() => getDilution(1, 0.1, volume)).toThrow(
                "Enter a volume greater than 0."
            );
        }
    });

    it("refuses a target stronger than the stock", () => {
        expect(() => getDilution(0.1, 1, 500)).toThrow(
            "The target is stronger than the stock. Dilution cannot make a solution more concentrated."
        );
    });
});
