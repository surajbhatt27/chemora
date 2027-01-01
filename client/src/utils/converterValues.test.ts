import { describe, expect, it } from "vitest";
import {
    ABSOLUTE_ZERO_MESSAGE,
    TOO_LARGE_MESSAGE,
    isPartialNumber,
    kelvinFrom,
    molarityFill,
    readValue,
    temperatureProblem,
    valueProblem,
} from "./converterValues";

describe("readValue", () => {
    it("reads a number from typed text", () => {
        expect(readValue("25")).toBe(25);
        expect(readValue("-300.5")).toBe(-300.5);
        expect(readValue("0.4004")).toBeCloseTo(0.4004, 10);
    });

    it("accepts a comma as the decimal mark when there is no dot", () => {
        expect(readValue("1,5")).toBe(1.5);
        expect(readValue("0,25")).toBeCloseTo(0.25, 10);
    });

    it("returns null for text that is not a number", () => {
        expect(readValue("")).toBeNull();
        expect(readValue("   ")).toBeNull();
        expect(readValue("abc")).toBeNull();
        expect(readValue(".")).toBeNull();
        expect(readValue("12abc")).toBeNull();
        expect(readValue("1,2,3")).toBeNull();
        expect(readValue("1,5.2")).toBeNull();
        expect(readValue("1.000,5")).toBeNull();
    });

    it("keeps an overflowing number so the caller can refuse it", () => {
        expect(readValue("1e400")).toBe(Number.POSITIVE_INFINITY);
    });
});

describe("isPartialNumber", () => {
    it("accepts blank text and text that can still become a number", () => {
        for (const text of ["", "  ", "-", "+", ".", ",", "1,", "1e", "1E+", "1e-", " -12,5e"]) {
            expect(isPartialNumber(text)).toBe(true);
        }
    });

    it("refuses text that cannot become a number", () => {
        for (const text of ["abc", "12abc", "1,2,3", "1,5.2", "e", "e5", "--", "1e5e"]) {
            expect(isPartialNumber(text)).toBe(false);
        }
    });
});

describe("valueProblem", () => {
    it("accepts an amount or a pressure of zero or more", () => {
        expect(valueProblem(0, "amount")).toBeNull();
        expect(valueProblem(2, "amount")).toBeNull();
        expect(valueProblem(0, "pressure")).toBeNull();
        expect(valueProblem(1, "pressure")).toBeNull();
    });

    it("refuses a negative amount or pressure", () => {
        expect(valueProblem(-5, "amount")).toBe("Enter an amount of 0 or more.");
        expect(valueProblem(-1, "pressure")).toBe(
            "Enter a pressure of 0 or more."
        );
    });

    it("refuses a volume of zero or less", () => {
        expect(valueProblem(0.25, "volume")).toBeNull();
        expect(valueProblem(0, "volume")).toBe("Enter a volume greater than 0.");
        expect(valueProblem(-2, "volume")).toBe("Enter a volume greater than 0.");
    });

    it("refuses a value too large to use", () => {
        for (const kind of ["amount", "pressure", "volume"] as const) {
            expect(valueProblem(Number.POSITIVE_INFINITY, kind)).toBe(
                TOO_LARGE_MESSAGE
            );
        }
    });
});

describe("kelvinFrom", () => {
    it("adds 273.15 to Celsius", () => {
        expect(kelvinFrom(0, "celsius")).toBeCloseTo(273.15, 10);
        expect(kelvinFrom(25, "celsius")).toBeCloseTo(298.15, 10);
        expect(kelvinFrom(-273.15, "celsius")).toBe(0);
    });

    it("converts Fahrenheit through Celsius", () => {
        expect(kelvinFrom(32, "fahrenheit")).toBeCloseTo(273.15, 10);
        expect(kelvinFrom(212, "fahrenheit")).toBeCloseTo(373.15, 10);
        expect(kelvinFrom(-459.67, "fahrenheit")).toBe(0);
    });

    it("leaves Kelvin as it is", () => {
        expect(kelvinFrom(298.15, "kelvin")).toBe(298.15);
        expect(kelvinFrom(0, "kelvin")).toBe(0);
    });
});

describe("temperatureProblem", () => {
    it("accepts absolute zero in each unit", () => {
        expect(temperatureProblem(-273.15, "celsius")).toBeNull();
        expect(temperatureProblem(-459.67, "fahrenheit")).toBeNull();
        expect(temperatureProblem(0, "kelvin")).toBeNull();
    });

    it("accepts a normal temperature in each unit", () => {
        expect(temperatureProblem(25, "celsius")).toBeNull();
        expect(temperatureProblem(77, "fahrenheit")).toBeNull();
        expect(temperatureProblem(298.15, "kelvin")).toBeNull();
    });

    it("refuses a temperature below absolute zero in each unit", () => {
        expect(temperatureProblem(-300, "celsius")).toBe(ABSOLUTE_ZERO_MESSAGE);
        expect(temperatureProblem(-500, "fahrenheit")).toBe(ABSOLUTE_ZERO_MESSAGE);
        expect(temperatureProblem(-1, "kelvin")).toBe(ABSOLUTE_ZERO_MESSAGE);
    });

    it("refuses a temperature too large to use", () => {
        for (const unit of ["celsius", "fahrenheit", "kelvin"] as const) {
            expect(temperatureProblem(Number.POSITIVE_INFINITY, unit)).toBe(
                TOO_LARGE_MESSAGE
            );
        }
    });
});

describe("molarityFill", () => {
    it("fills concentration from moles and volume", () => {
        expect(
            molarityFill("moles", { moles: 2, volume: 0.5, concentration: null })
        ).toEqual({ field: "concentration", value: 4 });
    });

    it("fills volume from moles and concentration when volume is empty", () => {
        expect(
            molarityFill("moles", { moles: 2, volume: null, concentration: 4 })
        ).toEqual({ field: "volume", value: 0.5 });
    });

    it("fills concentration when volume is edited and moles are known", () => {
        expect(
            molarityFill("volume", { moles: 2, volume: 0.5, concentration: null })
        ).toEqual({ field: "concentration", value: 4 });
    });

    it("fills moles from concentration and volume when concentration is edited", () => {
        expect(
            molarityFill("concentration", {
                moles: 2,
                volume: 0.5,
                concentration: 8,
            })
        ).toEqual({ field: "moles", value: 4 });
    });

    it("fills moles when volume is edited and only concentration is known", () => {
        expect(
            molarityFill("volume", { moles: null, volume: 0.5, concentration: 4 })
        ).toEqual({ field: "moles", value: 2 });
    });

    it("fills volume when concentration is edited and only moles are known", () => {
        expect(
            molarityFill("concentration", {
                moles: 2,
                volume: null,
                concentration: 4,
            })
        ).toEqual({ field: "volume", value: 0.5 });
    });

    it("returns no target when the other two fields are not known", () => {
        expect(
            molarityFill("moles", { moles: 2, volume: null, concentration: null })
        ).toBeNull();
    });

    it("clears the target field when the edited value is empty", () => {
        expect(
            molarityFill("moles", { moles: null, volume: 0.5, concentration: null })
        ).toEqual({ field: "concentration", value: null });
    });

    it("does not divide by a concentration of zero", () => {
        expect(
            molarityFill("moles", { moles: 2, volume: null, concentration: 0 })
        ).toEqual({ field: "volume", value: null });
    });
});
