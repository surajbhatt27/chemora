import { describe, expect, it } from "vitest";
import { molarityFromMass } from "./massConcentration";
import { getMolarMass } from "./molarMass";

describe("molarityFromMass", () => {
    it("converts a weighed mass and volume into mol/L", () => {
        expect(molarityFromMass(8.2, 500, 82)).toBeCloseTo(0.2, 10);
        expect(molarityFromMass(58.44, 1000, 58.44)).toBeCloseTo(1, 10);
        expect(molarityFromMass(1, 250, 100)).toBeCloseTo(0.04, 10);
    });

    it("agrees with a real salt's molar mass", () => {
        expect(
            molarityFromMass(8.2034, 500, getMolarMass("CH3COONa"))
        ).toBeCloseTo(0.2, 3);
    });

    it("rejects a mass that is not positive or not finite", () => {
        for (const mass of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(() => molarityFromMass(mass, 500, 82)).toThrow(
                "Enter a mass greater than 0."
            );
        }
    });

    it("rejects a volume that is not positive or not finite", () => {
        for (const volume of [0, -500, Number.NaN]) {
            expect(() => molarityFromMass(8.2, volume, 82)).toThrow(
                "Enter a volume greater than 0."
            );
        }
    });

    it("rejects a missing molar mass", () => {
        expect(() => molarityFromMass(8.2, 500, 0)).toThrow(
            "This substance has no molar mass to convert from."
        );
    });
});
