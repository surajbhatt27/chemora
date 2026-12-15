import { describe, expect, it } from "vitest";
import {
    GAS_CONSTANT,
    getCombinedGas,
    getIdealGas,
} from "./gasLaws";

describe("getIdealGas", () => {
    it("finds the moles from pressure, volume and temperature", () => {
        const { quantity, value } = getIdealGas({
            pressure: 1,
            volume: 22.414,
            temperature: 273.15,
        });

        expect(quantity).toBe("moles");
        expect(value).toBeCloseTo(1, 3);
    });

    it("finds the pressure from moles, volume and temperature", () => {
        const { quantity, value } = getIdealGas({
            moles: 1,
            volume: 22.414,
            temperature: 273.15,
        });

        expect(quantity).toBe("pressure");
        expect(value).toBeCloseTo(1, 3);
    });

    it("finds the volume from moles, pressure and temperature", () => {
        const { quantity, value } = getIdealGas({
            moles: 1,
            pressure: 1,
            temperature: 273.15,
        });

        expect(quantity).toBe("volume");
        expect(value).toBeCloseTo(22.414, 2);
    });

    it("finds the temperature from pressure, volume and moles", () => {
        const { quantity, value } = getIdealGas({
            pressure: 1,
            volume: 24.5,
            moles: 1,
        });

        expect(quantity).toBe("temperature");
        expect(value).toBeCloseTo(24.5 / GAS_CONSTANT, 6);
    });

    it("uses R = 0.082057 L atm per mol K", () => {
        const { value } = getIdealGas({ moles: 1, pressure: 1, temperature: 273.15 });

        expect(value).toBeCloseTo((1 * GAS_CONSTANT * 273.15) / 1, 10);
    });

    it("accepts a key that is set to undefined, as the screen does", () => {
        const { quantity, value } = getIdealGas({
            pressure: 1,
            volume: 22.414,
            moles: undefined,
            temperature: 273.15,
        });

        expect(quantity).toBe("moles");
        expect(value).toBeCloseTo(1, 3);
    });

    it("asks for exactly one empty value", () => {
        expect(() => getIdealGas({ pressure: 1, volume: 2 })).toThrow(
            "Fill in three of the four values and leave one empty."
        );
        expect(() =>
            getIdealGas({ pressure: 1, volume: 2, moles: 1, temperature: 300 })
        ).toThrow("Fill in three of the four values and leave one empty.");
        expect(() => getIdealGas({})).toThrow(
            "Fill in three of the four values and leave one empty."
        );
    });

    it("rejects a zero or negative value by name", () => {
        expect(() =>
            getIdealGas({ pressure: 1, volume: 0, temperature: 300 })
        ).toThrow("Enter a volume greater than 0.");
        expect(() =>
            getIdealGas({ pressure: 1, volume: 2, temperature: -1 })
        ).toThrow("Enter a temperature in kelvin greater than 0.");
        expect(() =>
            getIdealGas({ pressure: 1, volume: 2, moles: Number.NaN })
        ).toThrow("Enter an amount in moles greater than 0.");
    });

    it("names the pressure when it is the bad input", () => {
        expect(() =>
            getIdealGas({ pressure: -2, volume: 2, temperature: 300 })
        ).toThrow("Enter a pressure greater than 0.");
    });
});

describe("getCombinedGas", () => {
    it("halves the volume when the pressure doubles at a fixed temperature", () => {
        const answer = getCombinedGas(
            { pressure: 1, volume: 2, temperature: 300 },
            { pressure: 2, temperature: 300 }
        );

        expect(answer.quantity).toBe("volume");
        expect(answer.side).toBe(2);
        expect(answer.value).toBeCloseTo(1, 10);
    });

    it("doubles the temperature when the volume doubles at a fixed pressure", () => {
        const answer = getCombinedGas(
            { pressure: 1, volume: 1, temperature: 300 },
            { pressure: 1, volume: 2 }
        );

        expect(answer.quantity).toBe("temperature");
        expect(answer.side).toBe(2);
        expect(answer.value).toBeCloseTo(600, 10);
    });

    it("finds a starting value too", () => {
        const answer = getCombinedGas(
            { volume: 1, temperature: 300 },
            { pressure: 1, volume: 2, temperature: 300 }
        );

        expect(answer.quantity).toBe("pressure");
        expect(answer.side).toBe(1);
        expect(answer.value).toBeCloseTo(2, 10);
    });

    it("finds a starting temperature", () => {
        const answer = getCombinedGas(
            { pressure: 1, volume: 1 },
            { pressure: 2, volume: 1, temperature: 600 }
        );

        expect(answer.quantity).toBe("temperature");
        expect(answer.side).toBe(1);
        expect(answer.value).toBeCloseTo(300, 10);
    });

    it("asks for exactly one empty value", () => {
        expect(() =>
            getCombinedGas(
                { pressure: 1, volume: 2, temperature: 300 },
                { pressure: 2 }
            )
        ).toThrow("Fill in five of the six values and leave one empty.");

        expect(() =>
            getCombinedGas(
                { pressure: 1, volume: 2, temperature: 300 },
                { pressure: 2, volume: 1, temperature: 300 }
            )
        ).toThrow("Fill in five of the six values and leave one empty.");
    });

    it("rejects a zero value by its label", () => {
        expect(() =>
            getCombinedGas(
                { pressure: 0, volume: 2, temperature: 300 },
                { pressure: 2, temperature: 300 }
            )
        ).toThrow("Enter P₁ greater than 0.");
    });
});
